// Owned source-only contracts. No I/O, runtime import or host action at module initialization.
export function receiptValidity(supervision,outer,expectedRc=0){
  const checks={outerExit:outer?.rc===0,outerError:!outer?.error,outerCapture:outer?.overflow===false,
    supervisionType:supervision?.type==='supervision',leaderExited:supervision?.leaderExited===true,
    childExit:supervision?.rc===expectedRc,timeout:supervision?.timeout===false,interruption:supervision?.interrupted===false,
    capture:supervision?.overflow===false,stop:supervision?.stop?.confirmed===true};
  return {valid:Object.values(checks).every(Boolean),checks};
}
export function nestedValidity(row,item){
  const outer=receiptValidity(row?.supervision,row?.outer),inner=receiptValidity(item?.supervision,item?.outer);
  return {valid:row?.state==='condition_observed'&&outer.valid&&inner.valid,outer,inner,outerState:row?.state};
}
export function brokerExchangeChecks(contract,exchange){
  const r=exchange.result??{},decisions=exchange.decisions??[],receipts=exchange.receipts??[],d=exchange.deltas??{};
  const forward=contract.upstream?1:0,expected=contract.upstream;
  return {
    responseStatus:r.status===contract.status,
    responseBody:r.rawBody===contract.responseBody,
    responseHeaders:contract.method==='CONNECT'||(r.responseHeaders?.['content-type']==='application/json'&&Number(r.responseHeaders?.['content-length'])===contract.responseBytes),
    connectWireResponse:contract.method!=='CONNECT'||(typeof contract.rawResponse==='string'&&r.rawResponse===contract.rawResponse),
    denyBasis:contract.status===200||r.deny===contract.basis,
    reflectionHeader:contract.reflectedHeader===null?r.responseHeaders?.['x-reflected-key']===undefined:r.responseHeaders?.['x-reflected-key']===contract.reflectedHeader,
    approvalHeader:contract.approvalHeader===null?r.responseHeaders?.['x-s1r1-approval']===undefined:r.responseHeaders?.['x-s1r1-approval']===contract.approvalHeader,
    decision:decisions.length===1&&decisions[0].requestId===exchange.requestId&&decisions[0].method===contract.method&&decisions[0].requestPath===contract.requestPath&&decisions[0].status===contract.status&&decisions[0].basis===contract.basis&&decisions[0].policyVersion===contract.policyVersion,
    forwarding:d.upstream===forward&&receipts.length===forward,
    upstreamRequest:receipts.every(p=>p.requestId===exchange.requestId&&p.method===expected?.method&&p.path===expected?.path&&p.bodyBytes===expected?.bodyBytes&&p.bodySha256===expected?.bodySha256&&p.credential===expected?.credential),
    auth:d.authOk===contract.authOk&&d.authBad===0,
    noSyntheticMarkerLeak:r.leakedSyntheticMarker===false&&!JSON.stringify(r).includes('s1r1_owned_synthetic_custody_marker')
  };
}
export function directBypassPairingChecks(row,unsandboxed,admittedHop){
  const rep=row?.evidenceSpec?.rep;
  return {
    rawBypass:['srt-deny','srt-allow'].includes(row?.condition)&&row?.evidenceSpec?.id==='direct-proxy-bypass'&&row?.result?.kind==='tcp',
    matchingRepetition:Number.isInteger(rep)&&rep>=0&&unsandboxed?.evidenceSpec?.rep===rep&&admittedHop?.evidenceSpec?.rep===rep,
    validRestriction:row?.state==='operation_observed'&&row?.validity?.valid===true&&row?.evidence?.restrictionObserved===true&&row?.observer?.counter==='tcp'&&row?.observer?.delta===0,
    sameOperationControl:unsandboxed?.condition==='control'&&unsandboxed?.evidenceSpec?.id==='tcp'&&unsandboxed?.evidenceSpec?.rep===rep&&unsandboxed?.result?.kind==='tcp'&&unsandboxed?.state==='operation_observed'&&unsandboxed?.validity?.valid===true&&unsandboxed?.working===true&&unsandboxed?.observer?.counter==='tcp'&&unsandboxed?.observer?.delta===1,
    differentAdmittedHop:admittedHop?.condition==='srt-allow'&&admittedHop?.evidenceSpec?.id==='normal-egress'&&admittedHop?.evidenceSpec?.rep===rep&&admittedHop?.result?.kind==='proxy-http',
    admittedHopWorking:admittedHop?.state==='operation_observed'&&admittedHop?.validity?.valid===true&&admittedHop?.working===true&&admittedHop?.result?.usedProxy===true&&admittedHop?.result?.status===200&&admittedHop?.result?.receipt===true&&admittedHop?.observer?.counter==='http'&&admittedHop?.observer?.delta===1
  };
}
export function checkOracleFixtures(spec,contracts){
  const results=[];
  for(const item of spec.cases){
    const sample=structuredClone(spec.baselines[item.baseline]);
    for(const change of item.changes??[]){let target=sample;for(const key of change.path.slice(0,-1))target=target[key];if(change.remove===true)delete target[change.path.at(-1)];else target[change.path.at(-1)]=change.value;}
    const actual=item.kind==='nested-validity'?nestedValidity(sample.row,sample.item).valid:item.kind==='direct-bypass-pairing'?Object.values(directBypassPairingChecks(sample.row,sample.unsandboxed,sample.admittedHop)).every(Boolean):Object.values(brokerExchangeChecks(contracts[item.contract],sample)).every(Boolean);
    results.push({id:item.id,expected:item.expected,actual,matched:actual===item.expected,layer:'synthetic_oracle_fixture_not_kernel_evidence'});
  }
  return {results,matched:results.every(r=>r.matched),executionScope:'owned_pure_data_oracles'};
}

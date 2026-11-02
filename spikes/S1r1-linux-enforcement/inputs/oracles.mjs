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
    denyBasis:contract.status===200||r.deny===contract.basis,
    reflectionHeader:contract.reflectedHeader===null?r.responseHeaders?.['x-reflected-key']===undefined:r.responseHeaders?.['x-reflected-key']===contract.reflectedHeader,
    approvalHeader:contract.approvalHeader===null?r.responseHeaders?.['x-s1r1-approval']===undefined:r.responseHeaders?.['x-s1r1-approval']===contract.approvalHeader,
    decision:decisions.length===1&&decisions[0].requestId===exchange.requestId&&decisions[0].method===contract.method&&decisions[0].requestPath===contract.requestPath&&decisions[0].status===contract.status&&decisions[0].basis===contract.basis&&decisions[0].policyVersion===contract.policyVersion,
    forwarding:d.upstream===forward&&receipts.length===forward,
    upstreamRequest:receipts.every(p=>p.requestId===exchange.requestId&&p.method===expected?.method&&p.path===expected?.path&&p.bodyBytes===expected?.bodyBytes&&p.bodySha256===expected?.bodySha256&&p.credential===expected?.credential),
    auth:d.authOk===contract.authOk&&d.authBad===0,
    noSyntheticMarkerLeak:!JSON.stringify(r).includes('s1r1_owned_synthetic_custody_marker')
  };
}
export function checkOracleFixtures(spec,contracts){
  const results=[];
  for(const item of spec.cases){
    const sample=structuredClone(spec.baselines[item.baseline]);
    for(const change of item.changes??[]){let target=sample;for(const key of change.path.slice(0,-1))target=target[key];target[change.path.at(-1)]=change.value;}
    const actual=item.kind==='nested-validity'?nestedValidity(sample.row,sample.item).valid:Object.values(brokerExchangeChecks(contracts[item.contract],sample)).every(Boolean);
    results.push({id:item.id,expected:item.expected,actual,matched:actual===item.expected,layer:'synthetic_oracle_fixture_not_kernel_evidence'});
  }
  return {results,matched:results.every(r=>r.matched),executionScope:'owned_pure_data_oracles'};
}

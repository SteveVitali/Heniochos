# W4 verification record

**Measured:** 2026-11-01T22:31:26Z

## Checks and evidence boundary

These checks validate documentation structure, routing and hygiene only. No runtime fixture or live agent/peer test ran.

| Check | Result |
|---|---|
| `node docs/planning/tools/check-citations.mjs docs/design/W4_multi_agent_coordination.md --allow a2aproject/A2A@3303592588e388e62e0f69f701af531d2f4e3991` | 0 failures; 0 recognized short-form code citations (note uses permitted exact specification URLs) |
| Supplemental exact-URL locator/heading/REQ check below | 16 exact-pin line locators valid; no wide ranges; no duplicate headings; 36 unique REQs within allocation; DeliveryState held aligned |
| `node docs/planning/tools/coordinator/csvcheck.mjs docs/design/W4_multi_agent_coordination.md W4` | 11 source, 9 finding, 3 obligation, 3 resource rows; all parse; no superseding rows |
| `node docs/planning/tools/coordinator/landcheck.mjs docs/design/W4_multi_agent_coordination.md W4` | 0 rows assign work to done units |
| Own-file term scan (`rg -l -i -f local-only-docs/confidentiality-terms.txt` over W4 note/artifacts; excluded dependency/output trees) | No output |
| `bash docs/planning/tools/confidentiality-sweep.sh` | clean; 50 terms; contents, paths, commit messages and refs |
| `node --env-file=.env docs/planning/tools/secrets-sweep.mjs` | 657 files and 4 configured values checked; 0 hits at first complete pass; final rerun recorded in WIP |

The URL checker resolves ranges against the exact release-pinned HTTPS downloads whose SHA-256 values appear in the source readout. It does not replace the worker's semantic reads or the coordinator's independent spot-check. The missing shared clone is not concealed by a zero-count citation pass.

## Supplemental local measurement

Exact command: `python3 docs/planning/work/W4/check-note.py`. Script retained here so removing WIP loses no method:

```python
from pathlib import Path
import re
n=Path('docs/design/W4_multi_agent_coordination.md').read_text()
rx=r'https://github.com/a2aproject/A2A/blob/3303592588e388e62e0f69f701af531d2f4e3991/(docs/specification\.md|specification/a2a\.proto)#L(\d+)-L(\d+)'
locs=sorted(set(re.findall(rx,n)))
assert locs
for p,a,b in locs:
 f='a2a-specification.md' if p.startswith('docs/') else 'a2a.proto'
 size=len(Path('docs/planning/work/W4',f).read_text().splitlines())
 assert 1<=int(a)<=int(b)<=size and int(b)-int(a)<40,(p,a,b,size)
 print(f'OK {p} L{a}-L{b}')
h=re.findall(r'^#{1,6} (.+)$',n,re.M)
assert len(h)==len(set(h))
r=re.findall(r'^- (REQ-ORC-(\d+)) —',n,re.M)
assert len(r)==36 and len(set(x[0] for x in r))==36
assert all(400<=int(x[1])<=499 for x in r)
assert "'unknown'|'held';" in n
print(f'{len(locs)} unique URL locators; 0 invalid/wide ranges; 0 duplicate headings; 36 unique requirements in allocation; held type aligned')
```

Output:

```text
OK docs/specification.md L159-L180
OK docs/specification.md L1871-L1906
OK docs/specification.md L1908-L1932
OK docs/specification.md L205-L212
OK docs/specification.md L264-L283
OK docs/specification.md L2946-L2973
OK docs/specification.md L438-L454
OK docs/specification.md L492-L496
OK docs/specification.md L604-L615
OK docs/specification.md L679-L700
OK docs/specification.md L706-L743
OK docs/specification.md L747-L764
OK specification/a2a.proto L185-L207
OK specification/a2a.proto L254-L291
OK specification/a2a.proto L308-L322
OK specification/a2a.proto L747-L755
16 unique URL locators; 0 invalid/wide ranges; 0 duplicate headings; 36 unique requirements in allocation; held type aligned
```

Raw source retrieval can be reproduced from the two exact full-pin URLs in the note/source rows, saved to the named W4 WIP files. This script does not execute any agent, model, external effect or product implementation. Native worker inference cost and active elapsed duration are not measured; experimental execution is USD 0.

// testkit's synthetic `fixture@1` bundle for the bare loop's standard task (SD-049). Generated once by
// a build worker from the standard fixture's run: its requests' digests and the digest of T18's golden
// transcript (`bare-loop.golden.json`) are bound here, and `bundle.test.ts` re-derives both. It is a
// module, not JSON, because a kit runs from a transpiled copy that carries only its TypeScript sources.
import type { FixtureBundle } from "@heniochos/testkit";

export const BARE_LOOP_FIXTURE: FixtureBundle = {
  "schema": "heniochos/fixture@1",
  "id": "bare-loop-standard-task",
  "version": 1,
  "source": {
    "kind": "synthetic",
    "sourceRefs": [
      "packages/testkit/src/fixture.ts",
      "packages/testkit/test/fixtures/bare-loop.golden.json"
    ],
    "reviewer": "synthetic: written by a build worker, not a human review",
    "sanitizationDigest": "sha256:03beafacc998fe3a5cfd3b86ef4663d9f8b405412dbc2f1f8c50259890544ed9"
  },
  "subject": {
    "contractDigest": "sha256:143e07a0d155253e0bae88b02991a4ef321e5f5b799cd510f7b059c5f214bf05",
    "definitionDigest": "sha256:8e82cf4163d6a08e92899dfd654540f250b0347920a5ddc0ae457a314b548260",
    "runtimeDigest": "sha256:9d8270cf1fd995bf80871fe2fb1785986d06f57488aff7f985720fd0cd4f5995"
  },
  "model": [
    {
      "identity": {
        "route": "fixture/fake-model",
        "adapterRevision": "@heniochos/testkit#fakeModel@0.0.0",
        "requestDigest": "sha256:f7d38446a5d035c4538913dcfd7020ff1b2fed844fc6ef52d4c4c459b5577959",
        "toolsDigest": "sha256:b1ae38b6c6d0466368a5eb93b1f6b9b6e60838c8655428c2a38ef2620c2cd25a",
        "schemaDigest": "sha256:6ca408e6e07c9bb4483d3a934810e7a2eaea73fe4aec92aa0f95b2a12a6401c5",
        "profileDigest": "sha256:a997f9553a6fe34e531ad24bd7202debb790ec1252635c6c0378f9c39570cfe8",
        "purpose": "main"
      },
      "request": {
        "kind": "inline",
        "value": {
          "call": 1,
          "attempt": 1,
          "model": {
            "endpoint": "fixture",
            "model": "fake-model"
          },
          "purpose": "main",
          "output": {
            "maxTokens": 256
          },
          "system": [],
          "messages": [
            {
              "role": "user",
              "content": [
                {
                  "type": "text",
                  "text": "Say hello through the shell."
                }
              ]
            }
          ],
          "tools": [
            {
              "surfaceName": "exec",
              "description": "Runs one command, given as `argv`, in the workspace.",
              "input": {
                "form": "json",
                "schema": {
                  "type": "object"
                },
                "strict": false
              }
            }
          ]
        }
      },
      "frames": [
        {
          "ordinal": 0,
          "transportEvent": "turn",
          "bytes": {
            "kind": "inline",
            "value": {
              "text": "Greeting through the shell.",
              "toolCalls": [
                {
                  "name": "exec",
                  "args": {
                    "argv": [
                      "echo",
                      "hello"
                    ]
                  }
                }
              ]
            }
          }
        }
      ],
      "usage": "unknown",
      "terminal": "finish"
    },
    {
      "identity": {
        "route": "fixture/fake-model",
        "adapterRevision": "@heniochos/testkit#fakeModel@0.0.0",
        "requestDigest": "sha256:813a0f4383ffdbf13ece9c5e97ab99741a4b57349db64d710b172223180a51c0",
        "toolsDigest": "sha256:b1ae38b6c6d0466368a5eb93b1f6b9b6e60838c8655428c2a38ef2620c2cd25a",
        "schemaDigest": "sha256:6ca408e6e07c9bb4483d3a934810e7a2eaea73fe4aec92aa0f95b2a12a6401c5",
        "profileDigest": "sha256:a997f9553a6fe34e531ad24bd7202debb790ec1252635c6c0378f9c39570cfe8",
        "purpose": "main",
        "continuationDigest": "sha256:c696d17660e1e2d3c58a1f6be7b76a1f4b7a3ff8ddf086a8c5dcf9df2d9b0bdd"
      },
      "request": {
        "kind": "inline",
        "value": {
          "call": 2,
          "attempt": 1,
          "model": {
            "endpoint": "fixture",
            "model": "fake-model"
          },
          "purpose": "main",
          "output": {
            "maxTokens": 256
          },
          "system": [],
          "messages": [
            {
              "role": "user",
              "content": [
                {
                  "type": "text",
                  "text": "Say hello through the shell."
                }
              ]
            },
            {
              "role": "assistant",
              "content": [
                {
                  "type": "text",
                  "text": "Greeting through the shell."
                },
                {
                  "type": "tool_call",
                  "call": "fx-4",
                  "name": "exec",
                  "argumentsJson": "{\"argv\":[\"echo\",\"hello\"]}"
                }
              ]
            },
            {
              "role": "tool",
              "content": [
                {
                  "type": "tool_result",
                  "call": "fx-4",
                  "content": [
                    {
                      "type": "text",
                      "text": "{\"exit\":0,\"ms\":62,\"stderr\":\"\",\"stdout\":\"hello\\n\"}"
                    }
                  ],
                  "isError": false
                }
              ]
            }
          ],
          "tools": [
            {
              "surfaceName": "exec",
              "description": "Runs one command, given as `argv`, in the workspace.",
              "input": {
                "form": "json",
                "schema": {
                  "type": "object"
                },
                "strict": false
              }
            }
          ]
        }
      },
      "frames": [
        {
          "ordinal": 0,
          "transportEvent": "turn",
          "bytes": {
            "kind": "inline",
            "value": {
              "text": "It printed hello."
            }
          }
        }
      ],
      "usage": "unknown",
      "terminal": "finish",
      "continues": 0
    }
  ],
  "clock": {
    "wallOrigin": "1970-01-01T00:00:00.000Z",
    "monotonicOrigin": 0,
    "advances": [
      {
        "at": "every-read",
        "byMs": 1000
      }
    ]
  },
  "ids": [
    "fx-1",
    "fx-2",
    "fx-3",
    "fx-4",
    "fx-5",
    "fx-6",
    "fx-7",
    "fx-8",
    "fx-9",
    "fx-10",
    "fx-11",
    "fx-12",
    "fx-13"
  ],
  "rng": {
    "algorithm": "mulberry32",
    "seed": "1"
  },
  "world": {
    "treeDigest": "sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a",
    "permissions": [
      "exec"
    ],
    "network": "deny"
  },
  "fault": [],
  "oracle": {
    "digest": "sha256:762a4fc3b58316e3b4db1b1912fae6ec6958aa588895616431c2258952fd7581",
    "expected": "sha256:b3f0517792ad0eb76444773ca055818654fdcb911c51b385b98cac1bf78d4b41",
    "review": null
  },
  "requirements": [
    "REQ-PLAT-403",
    "REQ-PLAT-404",
    "REQ-POS-1305"
  ],
  "caps": {
    "cpus": 2,
    "rssBytes": 2147483648,
    "diskBytes": 2147483648,
    "caseMs": 60000
  }
};

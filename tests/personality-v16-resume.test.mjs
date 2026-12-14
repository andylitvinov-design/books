import test from 'node:test'
import assert from 'node:assert/strict'
import {v16ResumeSelection} from '../lib/app/personality-v16-resume.mjs'
const cases=[
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "a",
          "linkedResult": {
            "id": "r1"
          }
        },
        {
          "placementId": "b",
          "linkedResult": {
            "id": "r2"
          },
          "currentRunId": "rb"
        },
        {
          "placementId": "c",
          "currentRunId": "rc"
        },
        {
          "placementId": "d",
          "currentRunId": "rd"
        }
      ]
    },
    {},
    {
      "lesson": 1,
      "placementId": "b"
    }
  ],
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "a",
          "linkedResult": {
            "id": "r1"
          }
        },
        {
          "placementId": "b",
          "linkedResult": {
            "id": "r2"
          },
          "currentRunId": "rb"
        },
        {
          "placementId": "c",
          "currentRunId": "rc"
        },
        {
          "placementId": "d",
          "currentRunId": "rd"
        }
      ]
    },
    {
      "lesson": 2
    },
    {
      "lesson": 2,
      "placementId": "c"
    }
  ],
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "a",
          "linkedResult": {
            "id": "r1"
          }
        },
        {
          "placementId": "b",
          "linkedResult": {
            "id": "r2"
          },
          "currentRunId": "rb"
        },
        {
          "placementId": "c",
          "currentRunId": "rc"
        },
        {
          "placementId": "d",
          "currentRunId": "rd"
        }
      ]
    },
    {
      "lesson": 3
    },
    null
  ],
  [
    {
      "enrolled": false,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "a",
          "linkedResult": {
            "id": "r1"
          }
        },
        {
          "placementId": "b",
          "linkedResult": {
            "id": "r2"
          },
          "currentRunId": "rb"
        },
        {
          "placementId": "c",
          "currentRunId": "rc"
        },
        {
          "placementId": "d",
          "currentRunId": "rd"
        }
      ]
    },
    {},
    null
  ],
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "d",
          "currentRunId": "rd"
        }
      ]
    },
    {},
    null
  ],
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "a",
          "linkedResult": {
            "id": "r1"
          }
        }
      ]
    },
    {},
    null
  ],
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "a",
          "linkedResult": {
            "id": "r1"
          }
        },
        {
          "placementId": "b",
          "linkedResult": {
            "id": "r2"
          },
          "currentRunId": "rb"
        },
        {
          "placementId": "c",
          "currentRunId": "rc"
        },
        {
          "placementId": "d",
          "currentRunId": "rd"
        },
        {
          "placementId": "a",
          "currentRunId": "ra"
        }
      ]
    },
    {
      "lesson": 1,
      "preferredPlacementId": "b"
    },
    {
      "lesson": 1,
      "placementId": "b"
    }
  ],
  [
    {
      "enrolled": true,
      "battery": {
        "modules": [
          {
            "lessons": [
              {
                "number": 1,
                "tests": [
                  {
                    "placementId": "a",
                    "available": true,
                    "preferredEditionId": "da"
                  },
                  {
                    "placementId": "b",
                    "available": true,
                    "preferredEditionId": "db"
                  }
                ]
              },
              {
                "number": 2,
                "tests": [
                  {
                    "placementId": "c",
                    "available": true,
                    "preferredEditionId": "dc"
                  },
                  {
                    "placementId": "d",
                    "available": false,
                    "preferredEditionId": "dd"
                  }
                ]
              }
            ]
          }
        ]
      },
      "progress": [
        {
          "placementId": "unknown",
          "currentRunId": "r"
        }
      ]
    },
    {},
    null
  ]
]
for(const [i,[snapshot,options,expected]] of cases.entries())test('V16 verified resume case '+(i+1),()=>assert.deepEqual(v16ResumeSelection(snapshot,options),expected))

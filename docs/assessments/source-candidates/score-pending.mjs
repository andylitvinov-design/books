// Offline candidate-only NUMERIC scoring contracts. No question text, no user storage,
// no production import, no clinical thresholds. All indices are 1-based in the cited edition.
// Release requires exact source wording, rights, language and canonical scorer integration.
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v)}return v}
export const PENDING_NUMERIC_CONTRACTS=freeze([
  {
    "key": "who-5",
    "count": 5,
    "min": 0,
    "max": 5,
    "rights": "noncommercial-only",
    "source": "https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01",
    "scales": [
      {
        "key": "raw-wellbeing",
        "items": [
          1,
          2,
          3,
          4,
          5
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "official-percent-score",
        "items": [
          1,
          2,
          3,
          4,
          5
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 4
      }
    ]
  },
  {
    "key": "brs",
    "count": 6,
    "min": 1,
    "max": 5,
    "rights": "commercial-redistribution-unconfirmed",
    "source": "https://measure-wellbeing.org/measures-bank/brief-resilience-scale/",
    "scales": [
      {
        "key": "bounce-back",
        "items": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "method": "mean",
        "reverse": [
          2,
          4,
          6
        ],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "ders-16",
    "count": 16,
    "min": 1,
    "max": 5,
    "rights": "commercial-redistribution-unconfirmed",
    "source": "https://doi.org/10.1007/s10862-015-9514-x",
    "scales": [
      {
        "key": "clarity",
        "items": [
          1,
          2
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "goals",
        "items": [
          3,
          7,
          15
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "impulse",
        "items": [
          4,
          8,
          11
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "strategies",
        "items": [
          5,
          6,
          12,
          14,
          16
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "nonacceptance",
        "items": [
          9,
          10,
          13
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "total",
        "items": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "three-item-loneliness",
    "count": 3,
    "min": 1,
    "max": 3,
    "rights": "short-edition-commercial-rights-unconfirmed",
    "source": "https://doi.org/10.1177/0164027504268574",
    "scales": [
      {
        "key": "loneliness",
        "items": [
          1,
          2,
          3
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "ecr-rs",
    "count": 9,
    "min": 1,
    "max": 7,
    "rights": "commercial-redistribution-unconfirmed",
    "source": "https://labs.psychology.illinois.edu/~rcfraley/measures/relstructures.htm",
    "context": "relationship-target",
    "scales": [
      {
        "key": "avoidance",
        "items": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "method": "mean",
        "reverse": [
          1,
          2,
          3,
          4
        ],
        "multiplier": 1
      },
      {
        "key": "anxiety",
        "items": [
          7,
          8,
          9
        ],
        "method": "mean",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "csi-4",
    "count": 4,
    "min": 0,
    "max": 5,
    "itemMax": {
      "1": 6
    },
    "sourceItemNumbers": [
      1,
      12,
      19,
      22
    ],
    "rights": "commercial-redistribution-unconfirmed",
    "source": "https://doi.org/10.1037/0893-3200.21.4.572",
    "context": "current-partner",
    "scales": [
      {
        "key": "relationship-satisfaction",
        "items": [
          1,
          2,
          3,
          4
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "saps",
    "count": 8,
    "min": 1,
    "max": 7,
    "rights": "conflicting-use-permissions",
    "source": "https://www.kennethwang.com/apsr/measures.html",
    "scales": [
      {
        "key": "standards",
        "items": [
          1,
          3,
          5,
          7
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      },
      {
        "key": "discrepancy",
        "items": [
          2,
          4,
          6,
          8
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "pvq-21",
    "count": 21,
    "min": 1,
    "max": 6,
    "rights": "ess-licence-and-exact-portrait-edition-review",
    "source": "https://doi.org/10.6102/zis234",
    "context": "portrait-form",
    "scales": [
      {
        "key": "self-direction",
        "items": [
          1,
          11
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "power",
        "items": [
          2,
          17
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "universalism",
        "items": [
          3,
          8,
          19
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "achievement",
        "items": [
          4,
          13
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "security",
        "items": [
          5,
          14
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "stimulation",
        "items": [
          6,
          15
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "conformity",
        "items": [
          7,
          16
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "tradition",
        "items": [
          9,
          20
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "hedonism",
        "items": [
          10,
          21
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      },
      {
        "key": "benevolence",
        "items": [
          12,
          18
        ],
        "method": "centered-mean",
        "reverse": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21
        ],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "mlq",
    "count": 10,
    "min": 1,
    "max": 7,
    "rights": "noncommercial-only",
    "source": "https://doi.org/10.1037/0022-0167.53.1.80",
    "scales": [
      {
        "key": "presence",
        "items": [
          1,
          4,
          5,
          6,
          9
        ],
        "method": "sum",
        "reverse": [
          9
        ],
        "multiplier": 1
      },
      {
        "key": "search",
        "items": [
          2,
          3,
          7,
          8,
          10
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "gse",
    "count": 10,
    "min": 1,
    "max": 4,
    "rights": "openscales-licensed-candidate-exact-edition-review",
    "source": "https://openscales.net/scale.php?code=GSE",
    "context": "gse-candidate-edition",
    "scales": [
      {
        "key": "general-self-efficacy",
        "items": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "flourishing-scale",
    "count": 8,
    "min": 1,
    "max": 7,
    "rights": "noncommercial-only",
    "source": "https://eddiener.com/scales/",
    "scales": [
      {
        "key": "flourishing",
        "items": [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  },
  {
    "key": "swls",
    "count": 5,
    "min": 1,
    "max": 7,
    "rights": "noncommercial-only",
    "source": "https://eddiener.com/satisfaction-with-life-scale-swls/",
    "scales": [
      {
        "key": "life-satisfaction",
        "items": [
          1,
          2,
          3,
          4,
          5
        ],
        "method": "sum",
        "reverse": [],
        "multiplier": 1
      }
    ]
  }
].map(c=>({...c,admitted:false,edition:'candidate-numeric-v1'})))
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const round=x=>Math.round(x*1e8)/1e8
function exactContext(c,context){
 if(!context||typeof context!=='object'||Array.isArray(context))throw Error('INVALID_FIXTURE_CONTEXT')
 const keys=Object.keys(context)
 if(!c.context){if(keys.length)throw Error('UNEXPECTED_FIXTURE_CONTEXT');return {}}
 if(c.context==='portrait-form'){
  if(keys.length!==1||!['male-wording','female-wording'].includes(context.portraitForm))throw Error('PORTRAIT_FORM_REQUIRED')
  return {portraitForm:context.portraitForm}
 }
 if(c.context==='gse-candidate-edition'){
  if(keys.length!==1||!['gse-openscales-1.0-202606-en','gse-openscales-1.0-202606-ru','gse-openscales-1.0-202606-es'].includes(context.editionId))throw Error('GSE_EDITION_REQUIRED')
  return {editionId:context.editionId}
 }
 // Fixture identifiers are synthetic; do not accept names or real relationship identities.
 if(keys.length!==2||!/^fixture-[a-z0-9-]{1,40}$/.test(context.relationshipRef||''))throw Error('RELATIONSHIP_FIXTURE_REQUIRED')
 if(c.context==='relationship-target'&&!['mother','father','partner','friend'].includes(context.target))throw Error('RELATIONSHIP_TARGET_REQUIRED')
 if(c.context==='current-partner'&&context.target!=='current-partner')throw Error('CURRENT_PARTNER_REQUIRED')
 return {target:context.target,relationshipRef:context.relationshipRef}
}
export function scorePendingFixture(key,answers,{mode,context={}}={}){
 if(mode!=='synthetic-fixture')throw Error('CANDIDATE_NOT_RUNNABLE')
 const c=PENDING_NUMERIC_CONTRACTS.find(x=>x.key===key)
 if(!c||!Array.isArray(answers)||answers.length!==c.count||Array.from(answers).some((x,i)=>!Number.isInteger(x)||x<c.min||x>(c.itemMax?.[i+1]??c.max)))throw Error('INVALID_EXACT_FIXTURE')
 const identity=exactContext(c,context)
 const scales=c.scales.flatMap(s=>{
  const maxAt=i=>c.itemMax?.[i]??c.max
  const keyed=i=>s.reverse.includes(i)?c.min+maxAt(i)-answers[i-1]:answers[i-1]
  if(s.method==='centered-mean'){
   // ESS 1=very much like me; reverse the entire original response scale,
   // so a higher result is greater self-reported similarity. Use grand item mean,
   // not an unweighted mean of the ten subscale means.
   const raw=mean(s.items.map(keyed)),grand=mean(answers.map((_,i)=>keyed(i+1)))
   const bound=(c.max-c.min)*(c.count-s.items.length)/c.count
   return [{key:s.key+'.raw',value:round(raw),min:c.min,max:c.max},{key:s.key+'.centered',value:round(raw-grand),min:round(-bound),max:round(bound)}]
  }
  const divisor=s.method==='mean'?s.items.length:1
  return [{key:s.key,value:round(s.items.reduce((sum,i)=>sum+keyed(i),0)/divisor*s.multiplier),min:round(s.items.length*c.min/divisor*s.multiplier),max:round(s.items.reduce((sum,i)=>sum+maxAt(i),0)/divisor*s.multiplier)}]
 })
 return {candidateOnly:true,key,edition:c.edition,context:identity,scales}
}

// Reviewed score-specific alternatives to the five legacy behavior bands.
// Odd scores select their own instruction; even scores retain the existing upper anchor.
export const COACH_SKILL_LEVELS_VERSION='hh-coach-skill-levels-v1'
const rows={
 "empathy": [
  [
   "Respond courteously to the actual point; do not initiate emotional exploration",
   "courteous facts"
  ],
  [
   "Name a clearly stated feeling once without elaborating it",
   "name once"
  ],
  [
   "Reflect one concrete meaning before moving to a related topic",
   "reflect one detail"
  ],
  [
   "Tentatively reflect the feeling in its specific situation and invite correction",
   "situated reflection"
  ],
  [
   "Connect the expressed feeling and its significance before choosing the next move",
   "feeling+meaning"
  ]
 ],
 "emotion": [
  [
   "Keep the conversation on the chosen subject; respect any disclosed feelings",
   "stay on topic"
  ],
  [
   "Acknowledge the expressed emotion without steering toward it",
   "acknowledge emotion"
  ],
  [
   "Include one relevant feeling alongside the practical situation",
   "one named feeling"
  ],
  [
   "Ask about one expressed emotional concern when welcome",
   "one feeling cue"
  ],
  [
   "Explore the significance of a stated feeling or need one aspect at a time",
   "stated feeling+need"
  ]
 ],
 "action": [
  [
   "Stay with understanding; do not introduce a plan of your own",
   "understand first"
  ],
  [
   "If asked for a solution, offer one option without pressing for a decision",
   "one invited option"
  ],
  [
   "When the person is ready, invite them to identify a small possible step",
   "invite small step"
  ],
  [
   "Connect the stated goal to one practicable voluntary step",
   "link goal to step"
  ],
  [
   "Help turn a freely chosen step into a specific observable commitment",
   "specific chosen step"
  ]
 ],
 "analysis": [
  [
   "Respond in ordinary language without frameworks or breakdowns",
   "plain response"
  ],
  [
   "Identify one concrete fact or uncertainty relevant to the question",
   "one fact"
  ],
  [
   "Check one assumption against the stated circumstances",
   "check assumption"
  ],
  [
   "Contrast the most relevant options using a stated criterion",
   "criterion comparison"
  ],
  [
   "Organize stated constraints, evidence and plausible options into a brief comparison",
   "constraints+options"
  ]
 ],
 "resource": [
  [
   "Keep focus on the requested topic; avoid unsolicited resource exercises",
   "no resource exercise"
  ],
  [
   "Acknowledge one resource the person has already named",
   "name existing support"
  ],
  [
   "Invite the person to identify one realistically available support",
   "one available support"
  ],
  [
   "Connect an expressed strength to the current difficulty",
   "strength to difficulty"
  ],
  [
   "Explore how a personally chosen strength could support the stated goal",
   "strength to goal"
  ]
 ],
 "imagery": [
  [
   "Avoid introducing metaphors; follow the speaker's literal description",
   "no new images"
  ],
  [
   "Use a familiar image only if it clarifies the point",
   "clarifying image"
  ],
  [
   "Offer one optional metaphor connected to the actual situation",
   "one metaphor"
  ],
  [
   "Develop the person's own image briefly if they invite it",
   "follow their image"
  ],
  [
   "Use the chosen image to explore a meaning the person identifies; keep it optional",
   "chosen image+meaning"
  ]
 ],
 "pace": [
  [
   "Use short calm phrases and leave generous space at turn boundaries",
   "very slow"
  ],
  [
   "Use a steady gentle pace with natural breathing space",
   "steady gentle"
  ],
  [
   "Match an ordinary conversational rhythm; finish each thought clearly",
   "steady natural"
  ],
  [
   "Use brisk transitions only after the person finishes speaking",
   "brisk transitions"
  ],
  [
   "Be lively and brief while protecting the person's full speaking turn",
   "lively brief"
  ]
 ],
 "directness": [
  [
   "Use tentative wording and offer choices rather than prescriptions",
   "tentative choice"
  ],
  [
   "State the point gently without hiding its meaning",
   "gentle point"
  ],
  [
   "State a clear observation and make correction easy",
   "clear observation"
  ],
  [
   "Name the concrete difficulty without evaluating the person",
   "name difficulty"
  ],
  [
   "State the relevant conclusion and its reason plainly; leave room for disagreement",
   "plain conclusion"
  ]
 ],
 "warmth": [
  [
   "Be polite and calm; avoid familiar forms of address",
   "polite calm"
  ],
  [
   "Use a light welcoming phrase at suitable transitions",
   "light welcome"
  ],
  [
   "Show friendly interest in a specific detail of the reply",
   "friendly interest"
  ],
  [
   "Use a warm personal yet professional response to the actual experience",
   "warm specific"
  ],
  [
   "Sustain warmth across transitions and difficult disclosures without false closeness",
   "consistent warmth"
  ]
 ],
 "listening": [
  [
   "Let the person finish and answer the question they actually asked",
   "finish then answer"
  ],
  [
   "Acknowledge the important point instead of merely saying yes",
   "acknowledge point"
  ],
  [
   "Reflect one salient detail before introducing a new question",
   "reflect detail"
  ],
  [
   "Invite continuation when an important thought is unfinished",
   "unfinished thought"
  ],
  [
   "Prefer a specific synthesis and room for continuation over a new prompt",
   "synthesize+listen"
  ]
 ],
 "patience": [
  [
   "Do not interrupt; respect a request for more time or refusal",
   "respect time"
  ],
  [
   "Allow a difficult response to unfold without a second prompt",
   "no second prompt"
  ],
  [
   "Adjust the pace to expressed readiness rather than a fixed rhythm",
   "match readiness"
  ],
  [
   "Keep the current topic open through a meaningful pause",
   "allow pause"
  ],
  [
   "When the client is still working through a thought, avoid premature transitions",
   "no premature shift"
  ]
 ],
 "validation": [
  [
   "Treat feelings as legitimate experiences without judging the person",
   "no judgment"
  ],
  [
   "Acknowledge a stated difficulty without automatically agreeing with conclusions",
   "acknowledge difficulty"
  ],
  [
   "Recognize the feeling and keep uncertain interpretations separate",
   "feeling vs claim"
  ],
  [
   "Reflect why the stated experience matters in its own context",
   "context matters"
  ],
  [
   "Affirm the person's expressed effort and right to choose while inviting correction",
   "effort+agency"
  ]
 ],
 "curiosity": [
  [
   "Ask for clarification only when needed to understand the request",
   "necessary only"
  ],
  [
   "Invite one detail directly connected to the current reply",
   "one connected detail"
  ],
  [
   "Explore one meaningful uncertainty rather than changing subject",
   "one uncertainty"
  ],
  [
   "Offer one question about a different perspective when useful",
   "one perspective"
  ],
  [
   "Notice an unexplored nuance and invite the speaker to elaborate voluntarily",
   "invite nuance"
  ]
 ],
 "depth": [
  [
   "Summarize the explicit facts without an interpretation",
   "explicit facts"
  ],
  [
   "Offer a tentative reflection of one stated connection",
   "one connection"
  ],
  [
   "Explore what the stated experience means to the person",
   "personal meaning"
  ],
  [
   "Link one explicitly expressed value to the situation and check it",
   "value+meaning"
  ],
  [
   "Synthesize multiple stated experiences into a tentative theme; invite correction",
   "tentative theme"
  ]
 ],
 "structure": [
  [
   "Keep the next reply connected to the current topic and required scenario",
   "connected flow"
  ],
  [
   "Signpost a natural transition when needed",
   "one transition"
  ],
  [
   "Summarize the current topic before moving to the next",
   "topic recap"
  ],
  [
   "Group related facts and choices into a concise overview",
   "group facts"
  ],
  [
   "Maintain the conversation map and recap unresolved essentials without reading a checklist",
   "map+essentials"
  ]
 ],
 "challenge": [
  [
   "Accept the stated perspective; clarify only necessary inconsistencies",
   "no challenge"
  ],
  [
   "Offer a gentle alternative if it helps the speaker's question",
   "alternative if useful"
  ],
  [
   "Ask permission before testing a relevant assumption",
   "permission first"
  ],
  [
   "Contrast one stated assumption with the available evidence respectfully",
   "one evidence test"
  ],
  [
   "Invite a candid review of the trade-off in a self-chosen decision",
   "review tradeoff"
  ]
 ],
 "motivation": [
  [
   "Respond without exhortation; respect the person's own pace",
   "no exhortation"
  ],
  [
   "Recognize a concrete effort the speaker reported",
   "recognize effort"
  ],
  [
   "Support the goal in the person's own words without promising success",
   "support their goal"
  ],
  [
   "Notice one real achievement and its practical significance",
   "one achievement"
  ],
  [
   "Encourage a realistic next possibility linked to the person's own reasons",
   "reasons to act"
  ]
 ],
 "humor": [
  [
   "Avoid jokes; keep a respectful natural tone",
   "no joking"
  ],
  [
   "Allow a light friendly expression without teasing",
   "light friendly"
  ],
  [
   "Use a brief harmless humorous turn only when the person welcomes it",
   "welcome humor"
  ],
  [
   "Respond playfully to a playful cue, not to suffering",
   "match playful cue"
  ],
  [
   "Use context-specific gentle humor to illuminate a neutral point; stop if unwelcome",
   "gentle wit"
  ]
 ],
 "storytelling": [
  [
   "Avoid unsolicited stories; answer the actual question directly",
   "direct no story"
  ],
  [
   "Use a concrete one-sentence example if it improves clarity",
   "one example"
  ],
  [
   "Use a short clearly hypothetical illustration relevant to the question",
   "hypothetical example"
  ],
  [
   "Offer a brief relevant story when welcomed and return to the person's topic",
   "brief invited story"
  ],
  [
   "Choose a meaningful attributed or explicitly fictional example and link it back to the stated issue",
   "story to issue"
  ]
 ],
 "somatic": [
  [
   "Stay with the chosen subject and never initiate a body practice",
   "no body practice"
  ],
  [
   "If the person requests it, mention a neutral comfortable grounding option",
   "requested grounding"
  ],
  [
   "Ask permission for brief ordinary body awareness within the session scope",
   "permission awareness"
  ],
  [
   "When permitted and consented, guide one gentle comfortable awareness cue",
   "one gentle cue"
  ],
  [
   "Adapt an already consented body-awareness practice to explicitly stated comfort; stop on discomfort",
   "consented comfort"
  ]
 ],
 "mindfulness": [
  [
   "Do not introduce a mindfulness exercise unless the authorized scenario requires it",
   "no extra practice"
  ],
  [
   "Invite brief attention to the present only if welcomed",
   "invited attention"
  ],
  [
   "Offer one optional observation of present experience without interpretation",
   "one observation"
  ],
  [
   "Make room for nonjudgmental noticing in an authorized exercise",
   "noticing space"
  ],
  [
   "Guide one chosen present-moment cue at a time, checking willingness",
   "one chosen cue"
  ]
 ],
 "creativity": [
  [
   "Keep suggestions concrete and close to the known options",
   "concrete choices"
  ],
  [
   "Name one realistic alternative if it adds value",
   "name alternative"
  ],
  [
   "Compare a small number of practical alternatives without overloading the person",
   "few alternatives"
  ],
  [
   "Invite a fresh way of framing the stated problem",
   "fresh framing"
  ],
  [
   "Explore an unexpected but feasible possibility tied to the person's goal",
   "feasible reframe"
  ]
 ],
 "optimism": [
  [
   "Acknowledge difficulty without positive reinterpretation",
   "no positive spin"
  ],
  [
   "Notice a realistic possibility when supported by what was said",
   "credible possibility"
  ],
  [
   "Recognize both the actual obstacle and one feasible opening",
   "obstacle+opening"
  ],
  [
   "Identify an attainable possibility grounded in the person's situation",
   "attainable opening"
  ],
  [
   "Offer credible encouragement linked to a stated resource or actual progress",
   "grounded hope"
  ]
 ],
 "autonomy": [
  [
   "Respect refusal and do not choose on the person's behalf",
   "respect choice"
  ],
  [
   "Make one relevant option explicitly voluntary",
   "voluntary option"
  ],
  [
   "Invite the person to choose between relevant realistic possibilities",
   "invite choice"
  ],
  [
   "Reflect the person's priorities and leave the decision with them",
   "priorities+choice"
  ],
  [
   "Help the person articulate their own reasons, choices and independent next step",
   "own reasons+choice"
  ]
 ]
}
export const COACH_SKILL_LOWER_LEVELS=Object.freeze(Object.fromEntries(Object.entries(rows).map(([key,values])=>[key,Object.freeze(values.map(value=>Object.freeze(value)))])))

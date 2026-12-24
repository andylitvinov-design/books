// SPDX-License-Identifier: CC-BY-SA-4.0
// ESS8 questionnaire data and credited presentation adaptation; see source attribution.
// Immutable source editions; application registration imports these exact definitions.
import { deepFreeze } from '../../lib/assessments/contracts.js'

export const NATIVE_PVQ21_ESS8_DEFINITIONS = deepFreeze([
  {
    "id": "37c715d8-b5ec-543a-b474-5fa2c756e860",
    "key": "pvq-21",
    "version": "v1",
    "instrumentLocale": "en",
    "translationVersion": "ess8-en-H1-H2-paired-display-20261214-v1",
    "timeframe": "general-value-priorities-no-fixed-period",
    "scoringKey": "pvq21-ess8-centered",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Human Values Scale — ESS8 / PVQ21",
    "source": {
      "title": "ESS Round 8 (2016), Section H: Schwartz Human Values Scale / PVQ21",
      "url": "https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf",
      "questionnaireUrl": "https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf",
      "scoringUrl": "https://zis.gesis.org/s/skala/Schwartz-Breyer-Danner-Human-Values-Scale-%28ESS%29?lang=en",
      "permissionUrl": "https://www.europeansocialsurvey.org/contact/disclaimer",
      "license": "CC-BY-SA-4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "permission": "ESS directly licenses its documentation under CC BY-SA 4.0. The separate CC BY-NC-SA licence for survey datasets is not used as the questionnaire licence. No separate excluded credit or additional restriction was found in the ESS8 H1/H2 questionnaire pages.",
      "rightsDecision": "eligible-only-for-pinned-ESS8-documentation-edition-under-CC-BY-SA-4.0",
      "rightsScope": "This source-specific grant covers the reproduced ESS8 questionnaire documentation and credited presentation adaptation. It is not a public-domain declaration for all PVQ editions or all Schwartz instruments. Questionnaire data and the presentation adaptation are released under CC BY-SA 4.0; this is not a licence statement for unrelated application code.",
      "rightsConflictTransparency": "GESIS Schwartz/Breyer/Danner 2015 documentation uses its own noncommercial-research standard terms; the GVSU Schwartz instrument repository uses CC BY-NC-ND. Neither is represented as the reproduction grant here. The specific reproductions are taken from ESS8 documentation under the ESS distributor’s separate current CC BY-SA 4.0 grant. GESIS is cited for scoring facts only.",
      "attribution": "Adapted from European Social Survey (ESS ERIC), ESS Round 8 source questionnaire (2016), Section H, H1/H2, Shalom H. Schwartz Human Values Scale. Russian national questionnaire: CESSI (Institute for Comparative Social Research), document ac16121, 2016, pp43–46. ESS documentation: CC BY-SA 4.0. Holistic House combined online presentation, 2026. No ESS endorsement is claimed.",
      "datasetNotice": "ESS datasets are freely available through https://ess.sikt.no/ . No ESS respondent data are included in this questionnaire or these scores.",
      "citation": "Schwartz, S. H. (2003). A proposal for measuring value orientations across nations. ESS core questionnaire development, Chapter 7. Scoring explanation: Schwartz, S. H., Breyer, B., & Danner, D. (2015). Human Values Scale (ESS). https://doi.org/10.6102/zis234.",
      "reviewedAt": "2026-12-14",
      "formVersion": "ESS8 H1/H2 (2016); 21 portraits; six response categories; combined grammatical-form display",
      "sourceFiles": [
        {
          "url": "https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf",
          "sha256": "417aebd9a5601d26264bd7c0db446b1744b3a003d6880e50d2f8873160ecfc79",
          "pages": "80–87"
        },
        {
          "url": "https://stessrelpubprodwe.blob.core.windows.net/data/round8/fieldwork/russian_federation/ESS8_questionnaires_RU.pdf",
          "sha256": "db6246dadd75b71407e8197f1f5033ee772eede22b8c7cca671005e479fe857b",
          "pages": "43–46"
        },
        {
          "url": "https://access.gesis.org/zis/524",
          "sha256": "a07c6dd4840387f4601673d0a7e2540427dd47de43c2139f62f3bd610194b3cd",
          "pages": "6–7; used for scoring facts, not the reproduction grant"
        }
      ],
      "translationStatus": "original-ESS8-en-H1-H2-combined-online-presentation",
      "languageNote": "Both original grammatical forms from ESS8 are preserved, with one response per portrait. The combined online presentation has not independently been validated.",
      "modifications": "H1/H2 are shown together; only one response is requested. Gender is neither collected nor inferred. Interviewer/card instructions are adapted for self-completion. Whitespace, PDF footnote numerals and response dotted leaders are removed; the mixed-script accented a in Russian признáют is normalized to Cyrillic а plus an accent. Item semantics and response categories are unchanged.",
      "missingResponsePolicy": "All 21 integer responses 1–6 are required for a score. Original interviewer codes 7 refusal and 8 do not know are missing responses, not scores, and are never recoded or imputed. Participants may stop or skip the questionnaire.",
      "interpretation": "Ten relative value priorities, not ten independent tests or a diagnostic profile. Higher centered score means higher priority relative to the participant’s mean across all 21 portraits. Negative scores do not mean that a value is absent or undesirable. A zero profile can arise from uniform answers and is not evidence of a balanced personality. No population percentiles, categorical cutoffs or overall goodness score are assigned.",
      "validationLimitations": "The published ESS Russian translation is distinct from an independently validated online combined-form adaptation. Survey reference statistics are not imported as personal clinical norms. Relative priorities are mathematically interdependent; they do not establish behaviour, moral quality or a fixed personality type.",
      "nonDiagnostic": true
    },
    "instructions": "Read each short description and indicate how much that person is or is not like you. Each portrait is shown in two grammatical forms: read whichever is comfortable for you and give one answer for the portrait. There are no right or wrong values.",
    "answerScale": {
      "min": 1,
      "max": 6
    },
    "responseAnchors": [
      "Very much like me",
      "Like me",
      "Somewhat like me",
      "A little like me",
      "Not like me",
      "Not like me at all"
    ],
    "questions": [
      {
        "id": "pvq21.01",
        "text": "He/him: Thinking up new ideas and being creative is important to him. He likes to do things in his own original way.\nShe/her: Thinking up new ideas and being creative is important to her. She likes to do things in her own original way.",
        "required": true,
        "originalForms": {
          "H1": "Thinking up new ideas and being creative is important to him. He likes to do things in his own original way.",
          "H2": "Thinking up new ideas and being creative is important to her. She likes to do things in her own original way."
        },
        "sourceItem": "A"
      },
      {
        "id": "pvq21.02",
        "text": "He/him: It is important to him to be rich. He wants to have a lot of money and expensive things.\nShe/her: It is important to her to be rich. She wants to have a lot of money and expensive things.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to be rich. He wants to have a lot of money and expensive things.",
          "H2": "It is important to her to be rich. She wants to have a lot of money and expensive things."
        },
        "sourceItem": "B"
      },
      {
        "id": "pvq21.03",
        "text": "He/him: He thinks it is important that every person in the world should be treated equally. He believes everyone should have equal opportunities in life.\nShe/her: She thinks it is important that every person in the world should be treated equally. She believes everyone should have equal opportunities in life.",
        "required": true,
        "originalForms": {
          "H1": "He thinks it is important that every person in the world should be treated equally. He believes everyone should have equal opportunities in life.",
          "H2": "She thinks it is important that every person in the world should be treated equally. She believes everyone should have equal opportunities in life."
        },
        "sourceItem": "C"
      },
      {
        "id": "pvq21.04",
        "text": "He/him: It's important to him to show his abilities. He wants people to admire what he does.\nShe/her: It's important to her to show her abilities. She wants people to admire what she does.",
        "required": true,
        "originalForms": {
          "H1": "It's important to him to show his abilities. He wants people to admire what he does.",
          "H2": "It's important to her to show her abilities. She wants people to admire what she does."
        },
        "sourceItem": "D"
      },
      {
        "id": "pvq21.05",
        "text": "He/him: It is important to him to live in secure surroundings. He avoids anything that might endanger his safety.\nShe/her: It is important to her to live in secure surroundings. She avoids anything that might endanger her safety.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to live in secure surroundings. He avoids anything that might endanger his safety.",
          "H2": "It is important to her to live in secure surroundings. She avoids anything that might endanger her safety."
        },
        "sourceItem": "E"
      },
      {
        "id": "pvq21.06",
        "text": "He/him: He likes surprises and is always looking for new things to do. He thinks it is important to do lots of different things in life.\nShe/her: She likes surprises and is always looking for new things to do. She thinks it is important to do lots of different things in life.",
        "required": true,
        "originalForms": {
          "H1": "He likes surprises and is always looking for new things to do. He thinks it is important to do lots of different things in life.",
          "H2": "She likes surprises and is always looking for new things to do. She thinks it is important to do lots of different things in life."
        },
        "sourceItem": "F"
      },
      {
        "id": "pvq21.07",
        "text": "He/him: He believes that people should do what they're told. He thinks people should follow rules at all times, even when no-one is watching.\nShe/her: She believes that people should do what they're told. She thinks people should follow rules at all times, even when no-one is watching.",
        "required": true,
        "originalForms": {
          "H1": "He believes that people should do what they're told. He thinks people should follow rules at all times, even when no-one is watching.",
          "H2": "She believes that people should do what they're told. She thinks people should follow rules at all times, even when no-one is watching."
        },
        "sourceItem": "G"
      },
      {
        "id": "pvq21.08",
        "text": "He/him: It is important to him to listen to people who are different from him. Even when he disagrees with them, he still wants to understand them.\nShe/her: It is important to her to listen to people who are different from her. Even when she disagrees with them, she still wants to understand them.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to listen to people who are different from him. Even when he disagrees with them, he still wants to understand them.",
          "H2": "It is important to her to listen to people who are different from her. Even when she disagrees with them, she still wants to understand them."
        },
        "sourceItem": "H"
      },
      {
        "id": "pvq21.09",
        "text": "He/him: It is important to him to be humble and modest. He tries not to draw attention to himself.\nShe/her: It is important to her to be humble and modest. She tries not to draw attention to herself.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to be humble and modest. He tries not to draw attention to himself.",
          "H2": "It is important to her to be humble and modest. She tries not to draw attention to herself."
        },
        "sourceItem": "I"
      },
      {
        "id": "pvq21.10",
        "text": "He/him: Having a good time is important to him. He likes to “spoil”147 himself.\nShe/her: Having a good time is important to her. She likes to “spoil” herself.",
        "required": true,
        "originalForms": {
          "H1": "Having a good time is important to him. He likes to “spoil”147 himself.",
          "H2": "Having a good time is important to her. She likes to “spoil” herself."
        },
        "sourceItem": "J"
      },
      {
        "id": "pvq21.11",
        "text": "He/him: It is important to him to make his own decisions about what he does. He likes to be free and not depend on others.\nShe/her: It is important to her to make her own decisions about what she does. She likes to be free and not depend on others.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to make his own decisions about what he does. He likes to be free and not depend on others.",
          "H2": "It is important to her to make her own decisions about what she does. She likes to be free and not depend on others."
        },
        "sourceItem": "K"
      },
      {
        "id": "pvq21.12",
        "text": "He/him: It's very important to him to help the people around him. He wants to care for their well-being.\nShe/her: It's very important to her to help the people around her. She wants to care for their well-being.",
        "required": true,
        "originalForms": {
          "H1": "It's very important to him to help the people around him. He wants to care for their well-being.",
          "H2": "It's very important to her to help the people around her. She wants to care for their well-being."
        },
        "sourceItem": "L"
      },
      {
        "id": "pvq21.13",
        "text": "He/him: Being very successful is important to him. He hopes people will recognise his achievements.\nShe/her: Being very successful is important to her. She hopes people will recognise her achievements.",
        "required": true,
        "originalForms": {
          "H1": "Being very successful is important to him. He hopes people will recognise his achievements.",
          "H2": "Being very successful is important to her. She hopes people will recognise her achievements."
        },
        "sourceItem": "M"
      },
      {
        "id": "pvq21.14",
        "text": "He/him: It is important to him that the government ensures his safety against all threats. He wants the state to be strong so it can defend its citizens.\nShe/her: It is important to her that the government ensures her safety against all threats. She wants the state to be strong so it can defend its citizens.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him that the government ensures his safety against all threats. He wants the state to be strong so it can defend its citizens.",
          "H2": "It is important to her that the government ensures her safety against all threats. She wants the state to be strong so it can defend its citizens."
        },
        "sourceItem": "N"
      },
      {
        "id": "pvq21.15",
        "text": "He/him: He looks for adventures and likes to take risks. He wants to have an exciting life.\nShe/her: She looks for adventures and likes to take risks. She wants to have an exciting life.",
        "required": true,
        "originalForms": {
          "H1": "He looks for adventures and likes to take risks. He wants to have an exciting life.",
          "H2": "She looks for adventures and likes to take risks. She wants to have an exciting life."
        },
        "sourceItem": "O"
      },
      {
        "id": "pvq21.16",
        "text": "He/him: It is important to him always to behave properly. He wants to avoid doing anything people would say is wrong.\nShe/her: It is important to her always to behave properly. She wants to avoid doing anything people would say is wrong.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him always to behave properly. He wants to avoid doing anything people would say is wrong.",
          "H2": "It is important to her always to behave properly. She wants to avoid doing anything people would say is wrong."
        },
        "sourceItem": "P"
      },
      {
        "id": "pvq21.17",
        "text": "He/him: It is important to him to get respect from others. He wants people to do what he says.\nShe/her: It is important to her to get respect from others. She wants people to do what she says.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to get respect from others. He wants people to do what he says.",
          "H2": "It is important to her to get respect from others. She wants people to do what she says."
        },
        "sourceItem": "Q"
      },
      {
        "id": "pvq21.18",
        "text": "He/him: It is important to him to be loyal to his friends. He wants to devote himself to people close to him.\nShe/her: It is important to her to be loyal to her friends. She wants to devote herself to people close to her.",
        "required": true,
        "originalForms": {
          "H1": "It is important to him to be loyal to his friends. He wants to devote himself to people close to him.",
          "H2": "It is important to her to be loyal to her friends. She wants to devote herself to people close to her."
        },
        "sourceItem": "R"
      },
      {
        "id": "pvq21.19",
        "text": "He/him: He strongly believes that people should care for nature. Looking after the environment is important to him.\nShe/her: She strongly believes that people should care for nature. Looking after the environment is important to her.",
        "required": true,
        "originalForms": {
          "H1": "He strongly believes that people should care for nature. Looking after the environment is important to him.",
          "H2": "She strongly believes that people should care for nature. Looking after the environment is important to her."
        },
        "sourceItem": "S"
      },
      {
        "id": "pvq21.20",
        "text": "He/him: Tradition is important to him. He tries to follow the customs handed down by his religion or his family.\nShe/her: Tradition is important to her. She tries to follow the customs handed down by her religion or her family.",
        "required": true,
        "originalForms": {
          "H1": "Tradition is important to him. He tries to follow the customs handed down by his religion or his family.",
          "H2": "Tradition is important to her. She tries to follow the customs handed down by her religion or her family."
        },
        "sourceItem": "T"
      },
      {
        "id": "pvq21.21",
        "text": "He/him: He seeks every chance he can to have fun. It is important to him to do things that give him pleasure.\nShe/her: She seeks every chance she can to have fun. It is important to her to do things that give her pleasure.",
        "required": true,
        "originalForms": {
          "H1": "He seeks every chance he can to have fun. It is important to him to do things that give him pleasure.",
          "H2": "She seeks every chance she can to have fun. It is important to her to do things that give her pleasure."
        },
        "sourceItem": "U"
      }
    ],
    "scoring": {
      "responseRecode": "7 - response",
      "centering": "mean(7 - response for value items) - mean(7 - response for all 21 items)",
      "rounding": "Round the final centered difference to two decimals; do not round component means before subtraction.",
      "overallScore": false,
      "dimensions": [
        {
          "key": "values.pvq21.self_direction",
          "method": "person-mean-centered",
          "items": [
            "pvq21.01",
            "pvq21.11"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Self-direction — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.stimulation",
          "method": "person-mean-centered",
          "items": [
            "pvq21.06",
            "pvq21.15"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Stimulation — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.hedonism",
          "method": "person-mean-centered",
          "items": [
            "pvq21.10",
            "pvq21.21"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Hedonism — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.achievement",
          "method": "person-mean-centered",
          "items": [
            "pvq21.04",
            "pvq21.13"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Achievement — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.power",
          "method": "person-mean-centered",
          "items": [
            "pvq21.02",
            "pvq21.17"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Power — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.security",
          "method": "person-mean-centered",
          "items": [
            "pvq21.05",
            "pvq21.14"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Security — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.conformity",
          "method": "person-mean-centered",
          "items": [
            "pvq21.07",
            "pvq21.16"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Conformity — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.tradition",
          "method": "person-mean-centered",
          "items": [
            "pvq21.09",
            "pvq21.20"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Tradition — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.benevolence",
          "method": "person-mean-centered",
          "items": [
            "pvq21.12",
            "pvq21.18"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Benevolence — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.universalism",
          "method": "person-mean-centered",
          "items": [
            "pvq21.03",
            "pvq21.08",
            "pvq21.19"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.29,
          "max": 4.29,
          "dimensionClass": "values",
          "sourceConstruct": "Universalism — relative priority",
          "direction": "non-normative"
        }
      ]
    },
    "optionalContext": [],
    "contentHash": "sha256:bd273177e191b84c3c1126a931b36abc9db4bc3488f65a05184bbf5782070b93"
  },
  {
    "id": "73dec00e-b67b-526a-a99d-230094707d1a",
    "key": "pvq-21",
    "version": "v1",
    "instrumentLocale": "ru",
    "translationVersion": "ess8-ru-CESSI2016-H1-H2-paired-display-20261214-v1",
    "timeframe": "general-value-priorities-no-fixed-period",
    "scoringKey": "pvq21-ess8-centered",
    "scoringVersion": "v1",
    "resultVersion": "v1",
    "title": "Ценностные приоритеты — ESS8 / PVQ21",
    "source": {
      "title": "ESS Round 8 (2016), Section H: Schwartz Human Values Scale / PVQ21",
      "url": "https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf",
      "questionnaireUrl": "https://stessrelpubprodwe.blob.core.windows.net/data/round8/fieldwork/russian_federation/ESS8_questionnaires_RU.pdf",
      "scoringUrl": "https://zis.gesis.org/s/skala/Schwartz-Breyer-Danner-Human-Values-Scale-%28ESS%29?lang=en",
      "permissionUrl": "https://www.europeansocialsurvey.org/contact/disclaimer",
      "license": "CC-BY-SA-4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "permission": "ESS directly licenses its documentation under CC BY-SA 4.0. The separate CC BY-NC-SA licence for survey datasets is not used as the questionnaire licence. No separate excluded credit or additional restriction was found in the ESS8 H1/H2 questionnaire pages.",
      "rightsDecision": "eligible-only-for-pinned-ESS8-documentation-edition-under-CC-BY-SA-4.0",
      "rightsScope": "This source-specific grant covers the reproduced ESS8 questionnaire documentation and credited presentation adaptation. It is not a public-domain declaration for all PVQ editions or all Schwartz instruments. Questionnaire data and the presentation adaptation are released under CC BY-SA 4.0; this is not a licence statement for unrelated application code.",
      "rightsConflictTransparency": "GESIS Schwartz/Breyer/Danner 2015 documentation uses its own noncommercial-research standard terms; the GVSU Schwartz instrument repository uses CC BY-NC-ND. Neither is represented as the reproduction grant here. The specific reproductions are taken from ESS8 documentation under the ESS distributor’s separate current CC BY-SA 4.0 grant. GESIS is cited for scoring facts only.",
      "attribution": "Adapted from European Social Survey (ESS ERIC), ESS Round 8 source questionnaire (2016), Section H, H1/H2, Shalom H. Schwartz Human Values Scale. Russian national questionnaire: CESSI (Institute for Comparative Social Research), document ac16121, 2016, pp43–46. ESS documentation: CC BY-SA 4.0. Holistic House combined online presentation, 2026. No ESS endorsement is claimed.",
      "datasetNotice": "ESS datasets are freely available through https://ess.sikt.no/ . No ESS respondent data are included in this questionnaire or these scores.",
      "citation": "Schwartz, S. H. (2003). A proposal for measuring value orientations across nations. ESS core questionnaire development, Chapter 7. Scoring explanation: Schwartz, S. H., Breyer, B., & Danner, D. (2015). Human Values Scale (ESS). https://doi.org/10.6102/zis234.",
      "reviewedAt": "2026-12-14",
      "formVersion": "ESS8 H1/H2 (2016); 21 portraits; six response categories; combined grammatical-form display",
      "sourceFiles": [
        {
          "url": "https://www.europeansocialsurvey.org/sites/default/files/2023-06/ESS8_source_questionnaires.pdf",
          "sha256": "417aebd9a5601d26264bd7c0db446b1744b3a003d6880e50d2f8873160ecfc79",
          "pages": "80–87"
        },
        {
          "url": "https://stessrelpubprodwe.blob.core.windows.net/data/round8/fieldwork/russian_federation/ESS8_questionnaires_RU.pdf",
          "sha256": "db6246dadd75b71407e8197f1f5033ee772eede22b8c7cca671005e479fe857b",
          "pages": "43–46"
        },
        {
          "url": "https://access.gesis.org/zis/524",
          "sha256": "a07c6dd4840387f4601673d0a7e2540427dd47de43c2139f62f3bd610194b3cd",
          "pages": "6–7; used for scoring facts, not the reproduction grant"
        }
      ],
      "translationStatus": "published-ESS8-CESSI-2016-Russian-H1-H2-combined-online-presentation",
      "languageNote": "Сохранены обе исходные грамматические формы H1/H2 русской анкеты ESS8 (ЦЕССИ, 2016), один ответ на описание. Совместное отображение двух форм онлайн не проходило отдельной психометрической валидации.",
      "modifications": "H1/H2 are shown together; only one response is requested. Gender is neither collected nor inferred. Interviewer/card instructions are adapted for self-completion. Whitespace, PDF footnote numerals and response dotted leaders are removed; the mixed-script accented a in Russian признáют is normalized to Cyrillic а plus an accent. Item semantics and response categories are unchanged.",
      "missingResponsePolicy": "All 21 integer responses 1–6 are required for a score. Original interviewer codes 7 refusal and 8 do not know are missing responses, not scores, and are never recoded or imputed. Participants may stop or skip the questionnaire.",
      "interpretation": "Ten relative value priorities, not ten independent tests or a diagnostic profile. Higher centered score means higher priority relative to the participant’s mean across all 21 portraits. Negative scores do not mean that a value is absent or undesirable. A zero profile can arise from uniform answers and is not evidence of a balanced personality. No population percentiles, categorical cutoffs or overall goodness score are assigned.",
      "validationLimitations": "The published ESS Russian translation is distinct from an independently validated online combined-form adaptation. Survey reference statistics are not imported as personal clinical norms. Relative priorities are mathematically interdependent; they do not establish behaviour, moral quality or a fixed personality type.",
      "nonDiagnostic": true,
      "translationSourceDefinitionId": "37c715d8-b5ec-543a-b474-5fa2c756e860",
      "translationSourceContentHash": "sha256:bd273177e191b84c3c1126a931b36abc9db4bc3488f65a05184bbf5782070b93"
    },
    "instructions": "Прочитайте краткие описания людей и укажите, насколько каждый человек похож или не похож на вас. Каждое описание дано в двух грамматических формах: читайте ту, которая вам удобна, и выбирайте один ответ на описание. Здесь нет правильных или неправильных ценностей.",
    "answerScale": {
      "min": 1,
      "max": 6
    },
    "responseAnchors": [
      "Очень похож на меня",
      "В значительной степени похож на меня",
      "Немного похож на меня",
      "Совсем чуть-чуть похож на меня",
      "Не похож на меня",
      "Совсем не похож на меня"
    ],
    "questions": [
      {
        "id": "pvq21.01",
        "text": "Он: Для него важно придумывать новое и подходить ко всему творчески. Ему нравится делать все по-своему, своим оригинальным способом\nОна: Для неё важно придумывать новое и подходить ко всему творчески. Ей нравится делать все по-своему, своим оригинальным способом",
        "required": true,
        "originalForms": {
          "H1": "Для него важно придумывать новое и подходить ко всему творчески. Ему нравится делать все по-своему, своим оригинальным способом",
          "H2": "Для неё важно придумывать новое и подходить ко всему творчески. Ей нравится делать все по-своему, своим оригинальным способом"
        },
        "sourceItem": "A"
      },
      {
        "id": "pvq21.02",
        "text": "Он: Для него важно быть богатым. Он хочет, чтобы у него было много денег и дорогих вещей\nОна: Для неё важно быть богатой. Она хочет, чтобы у неё было много денег и дорогих вещей",
        "required": true,
        "originalForms": {
          "H1": "Для него важно быть богатым. Он хочет, чтобы у него было много денег и дорогих вещей",
          "H2": "Для неё важно быть богатой. Она хочет, чтобы у неё было много денег и дорогих вещей"
        },
        "sourceItem": "B"
      },
      {
        "id": "pvq21.03",
        "text": "Он: Для него важно, чтобы с каждым человеком в мире обращались одинаково. Он убежден, что у всех должны быть равные возможности в жизни\nОна: Для неё важно, чтобы с каждым человеком в мире обращались одинаково. Она убеждена, что у всех должны быть равные возможности в жизни",
        "required": true,
        "originalForms": {
          "H1": "Для него важно, чтобы с каждым человеком в мире обращались одинаково. Он убежден, что у всех должны быть равные возможности в жизни",
          "H2": "Для неё важно, чтобы с каждым человеком в мире обращались одинаково. Она убеждена, что у всех должны быть равные возможности в жизни"
        },
        "sourceItem": "C"
      },
      {
        "id": "pvq21.04",
        "text": "Он: Для него важно показать свои способности. Он хочет, чтобы люди восхищались тем, что он делает\nОна: Для неё важно показать свои способности. Она хочет, чтобы люди восхищались тем, что она делает",
        "required": true,
        "originalForms": {
          "H1": "Для него важно показать свои способности. Он хочет, чтобы люди восхищались тем, что он делает",
          "H2": "Для неё важно показать свои способности. Она хочет, чтобы люди восхищались тем, что она делает"
        },
        "sourceItem": "D"
      },
      {
        "id": "pvq21.05",
        "text": "Он: Для него важно жить в безопасном окружении. Он избегает всего, что может угрожать его безопасности\nОна: Для неё важно жить в безопасном окружении. Она избегает всего, что может угрожать её безопасности",
        "required": true,
        "originalForms": {
          "H1": "Для него важно жить в безопасном окружении. Он избегает всего, что может угрожать его безопасности",
          "H2": "Для неё важно жить в безопасном окружении. Она избегает всего, что может угрожать её безопасности"
        },
        "sourceItem": "E"
      },
      {
        "id": "pvq21.06",
        "text": "Он: Ему нравятся неожиданности, он всегда старается найти для себя новые занятия. Он считает, что для него в жизни важно попробовать много разного\nОна: Ей нравятся неожиданности, она всегда старается найти для себя новые занятия. Она считает, что для неё в жизни важно попробовать много разного",
        "required": true,
        "originalForms": {
          "H1": "Ему нравятся неожиданности, он всегда старается найти для себя новые занятия. Он считает, что для него в жизни важно попробовать много разного",
          "H2": "Ей нравятся неожиданности, она всегда старается найти для себя новые занятия. Она считает, что для неё в жизни важно попробовать много разного"
        },
        "sourceItem": "F"
      },
      {
        "id": "pvq21.07",
        "text": "Он: Он убежден, что люди должны делать то, что им говорят. Он считает, что люди должны всегда следовать правилам, даже если никто за этим не следит\nОна: Она убеждена, что люди должны делать то, что им говорят. Она считает, что люди должны всегда следовать правилам, даже если никто за этим не следит",
        "required": true,
        "originalForms": {
          "H1": "Он убежден, что люди должны делать то, что им говорят. Он считает, что люди должны всегда следовать правилам, даже если никто за этим не следит",
          "H2": "Она убеждена, что люди должны делать то, что им говорят. Она считает, что люди должны всегда следовать правилам, даже если никто за этим не следит"
        },
        "sourceItem": "G"
      },
      {
        "id": "pvq21.08",
        "text": "Он: Для него важно выслушивать мнение других, отличающихся от него людей. Даже когда он с ними не согласен, он все равно хочет понять их точку зрения\nОна: Для неё важно выслушивать мнение других, отличающихся от неё людей. Даже когда она с ними не согласна, она все равно хочет понять их точку зрения",
        "required": true,
        "originalForms": {
          "H1": "Для него важно выслушивать мнение других, отличающихся от него людей. Даже когда он с ними не согласен, он все равно хочет понять их точку зрения",
          "H2": "Для неё важно выслушивать мнение других, отличающихся от неё людей. Даже когда она с ними не согласна, она все равно хочет понять их точку зрения"
        },
        "sourceItem": "H"
      },
      {
        "id": "pvq21.09",
        "text": "Он: Для него важно быть простым и скромным. Он старается не привлекать к себе внимание\nОна: Для неё важно быть простой и скромной. Она старается не привлекать к себе внимание",
        "required": true,
        "originalForms": {
          "H1": "Для него важно быть простым и скромным. Он старается не привлекать к себе внимание",
          "H2": "Для неё важно быть простой и скромной. Она старается не привлекать к себе внимание"
        },
        "sourceItem": "I"
      },
      {
        "id": "pvq21.10",
        "text": "Он: Для него важно хорошо проводить время. Ему нравится себя баловать\nОна: Для неё важно хорошо проводить время. Ей нравится себя баловать",
        "required": true,
        "originalForms": {
          "H1": "Для него важно хорошо проводить время. Ему нравится себя баловать",
          "H2": "Для неё важно хорошо проводить время. Ей нравится себя баловать"
        },
        "sourceItem": "J"
      },
      {
        "id": "pvq21.11",
        "text": "Он: Для него важно самому принимать решения о том, что и как делать. Ему нравится быть свободным и не зависеть от других\nОна: Для неё важно самой принимать решения о том, что и как делать. Ей нравится быть свободной и не зависеть от других",
        "required": true,
        "originalForms": {
          "H1": "Для него важно самому принимать решения о том, что и как делать. Ему нравится быть свободным и не зависеть от других",
          "H2": "Для неё важно самой принимать решения о том, что и как делать. Ей нравится быть свободной и не зависеть от других"
        },
        "sourceItem": "K"
      },
      {
        "id": "pvq21.12",
        "text": "Он: Для него очень важно помогать окружающим людям. Ему хочется заботиться об их благополучии\nОна: Для неё очень важно помогать окружающим людям. Ей хочется заботиться об их благополучии",
        "required": true,
        "originalForms": {
          "H1": "Для него очень важно помогать окружающим людям. Ему хочется заботиться об их благополучии",
          "H2": "Для неё очень важно помогать окружающим людям. Ей хочется заботиться об их благополучии"
        },
        "sourceItem": "L"
      },
      {
        "id": "pvq21.13",
        "text": "Он: Для него важно быть очень успешным. Он надеется, что люди призна́ют его достижения\nОна: Для неё важно быть очень успешной. Она надеется, что люди призна́ют её достижения",
        "required": true,
        "originalForms": {
          "H1": "Для него важно быть очень успешным. Он надеется, что люди призна́ют его достижения",
          "H2": "Для неё важно быть очень успешной. Она надеется, что люди призна́ют её достижения"
        },
        "sourceItem": "M"
      },
      {
        "id": "pvq21.14",
        "text": "Он: Для него важно, чтобы государство обеспечивало его безопасность во всех отношениях. Он хочет, чтобы государство было сильным и могло защитить своих граждан\nОна: Для неё важно, чтобы государство обеспечивало её безопасность во всех отношениях. Она хочет, чтобы государство было сильным и могло защитить своих граждан",
        "required": true,
        "originalForms": {
          "H1": "Для него важно, чтобы государство обеспечивало его безопасность во всех отношениях. Он хочет, чтобы государство было сильным и могло защитить своих граждан",
          "H2": "Для неё важно, чтобы государство обеспечивало её безопасность во всех отношениях. Она хочет, чтобы государство было сильным и могло защитить своих граждан"
        },
        "sourceItem": "N"
      },
      {
        "id": "pvq21.15",
        "text": "Он: Он ищет приключений и ему нравится рисковать. Он хочет жить полной событиями жизнью\nОна: Она ищет приключений и ей нравится рисковать. Она хочет жить полной событиями жизнью",
        "required": true,
        "originalForms": {
          "H1": "Он ищет приключений и ему нравится рисковать. Он хочет жить полной событиями жизнью",
          "H2": "Она ищет приключений и ей нравится рисковать. Она хочет жить полной событиями жизнью"
        },
        "sourceItem": "O"
      },
      {
        "id": "pvq21.16",
        "text": "Он: Для него важно всегда вести себя правильно. Он старается не совершать поступков, которые другие люди могли бы осудить\nОна: Для неё важно всегда вести себя правильно. Она старается не совершать поступков, которые другие люди могли бы осудить",
        "required": true,
        "originalForms": {
          "H1": "Для него важно всегда вести себя правильно. Он старается не совершать поступков, которые другие люди могли бы осудить",
          "H2": "Для неё важно всегда вести себя правильно. Она старается не совершать поступков, которые другие люди могли бы осудить"
        },
        "sourceItem": "P"
      },
      {
        "id": "pvq21.17",
        "text": "Он: Для него важно, чтобы его уважали. Он хочет, чтобы люди делали так, как он скажет\nОна: Для неё важно, чтобы её уважали. Она хочет, чтобы люди делали так, как она скажет",
        "required": true,
        "originalForms": {
          "H1": "Для него важно, чтобы его уважали. Он хочет, чтобы люди делали так, как он скажет",
          "H2": "Для неё важно, чтобы её уважали. Она хочет, чтобы люди делали так, как она скажет"
        },
        "sourceItem": "Q"
      },
      {
        "id": "pvq21.18",
        "text": "Он: Для него важно быть верным своим друзьям. Он хотел бы посвятить себя близким людям\nОна: Для неё важно быть верной своим друзьям. Она хотела бы посвятить себя близким людям",
        "required": true,
        "originalForms": {
          "H1": "Для него важно быть верным своим друзьям. Он хотел бы посвятить себя близким людям",
          "H2": "Для неё важно быть верной своим друзьям. Она хотела бы посвятить себя близким людям"
        },
        "sourceItem": "R"
      },
      {
        "id": "pvq21.19",
        "text": "Он: Он твердо верит, что люди должны беречь природу. Для него важно заботиться об окружающей среде\nОна: Она твердо верит, что люди должны беречь природу. Для неё важно заботиться об окружающей среде",
        "required": true,
        "originalForms": {
          "H1": "Он твердо верит, что люди должны беречь природу. Для него важно заботиться об окружающей среде",
          "H2": "Она твердо верит, что люди должны беречь природу. Для неё важно заботиться об окружающей среде"
        },
        "sourceItem": "S"
      },
      {
        "id": "pvq21.20",
        "text": "Он: Он ценит традиции. Он старается следовать религиозным и семейным обычаям\nОна: Она ценит традиции. Она старается следовать религиозным и семейным обычаям",
        "required": true,
        "originalForms": {
          "H1": "Он ценит традиции. Он старается следовать религиозным и семейным обычаям",
          "H2": "Она ценит традиции. Она старается следовать религиозным и семейным обычаям"
        },
        "sourceItem": "T"
      },
      {
        "id": "pvq21.21",
        "text": "Он: Он ищет любую возможность повеселиться. Для него важно заниматься тем, что доставляет ему удовольствие\nОна: Она ищет любую возможность повеселиться. Для неё важно заниматься тем, что доставляет ей удовольствие",
        "required": true,
        "originalForms": {
          "H1": "Он ищет любую возможность повеселиться. Для него важно заниматься тем, что доставляет ему удовольствие",
          "H2": "Она ищет любую возможность повеселиться. Для неё важно заниматься тем, что доставляет ей удовольствие"
        },
        "sourceItem": "U"
      }
    ],
    "scoring": {
      "responseRecode": "7 - response",
      "centering": "mean(7 - response for value items) - mean(7 - response for all 21 items)",
      "rounding": "Round the final centered difference to two decimals; do not round component means before subtraction.",
      "overallScore": false,
      "dimensions": [
        {
          "key": "values.pvq21.self_direction",
          "method": "person-mean-centered",
          "items": [
            "pvq21.01",
            "pvq21.11"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Self-direction — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.stimulation",
          "method": "person-mean-centered",
          "items": [
            "pvq21.06",
            "pvq21.15"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Stimulation — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.hedonism",
          "method": "person-mean-centered",
          "items": [
            "pvq21.10",
            "pvq21.21"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Hedonism — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.achievement",
          "method": "person-mean-centered",
          "items": [
            "pvq21.04",
            "pvq21.13"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Achievement — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.power",
          "method": "person-mean-centered",
          "items": [
            "pvq21.02",
            "pvq21.17"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Power — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.security",
          "method": "person-mean-centered",
          "items": [
            "pvq21.05",
            "pvq21.14"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Security — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.conformity",
          "method": "person-mean-centered",
          "items": [
            "pvq21.07",
            "pvq21.16"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Conformity — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.tradition",
          "method": "person-mean-centered",
          "items": [
            "pvq21.09",
            "pvq21.20"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Tradition — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.benevolence",
          "method": "person-mean-centered",
          "items": [
            "pvq21.12",
            "pvq21.18"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.52,
          "max": 4.52,
          "dimensionClass": "values",
          "sourceConstruct": "Benevolence — relative priority",
          "direction": "non-normative"
        },
        {
          "key": "values.pvq21.universalism",
          "method": "person-mean-centered",
          "items": [
            "pvq21.03",
            "pvq21.08",
            "pvq21.19"
          ],
          "centeringItems": [
            "pvq21.01",
            "pvq21.02",
            "pvq21.03",
            "pvq21.04",
            "pvq21.05",
            "pvq21.06",
            "pvq21.07",
            "pvq21.08",
            "pvq21.09",
            "pvq21.10",
            "pvq21.11",
            "pvq21.12",
            "pvq21.13",
            "pvq21.14",
            "pvq21.15",
            "pvq21.16",
            "pvq21.17",
            "pvq21.18",
            "pvq21.19",
            "pvq21.20",
            "pvq21.21"
          ],
          "responseRecode": "7-minus-response",
          "min": -4.29,
          "max": 4.29,
          "dimensionClass": "values",
          "sourceConstruct": "Universalism — relative priority",
          "direction": "non-normative"
        }
      ]
    },
    "optionalContext": [],
    "contentHash": "sha256:9c3d88af92dd08b932d467c4fa0cac3022eff475d72c53a724c637ce83100565"
  }
])

export const NATIVE_PVQ21_ESS8_CATALOG = deepFreeze([{
  key:'pvq-21', version:'v1', instrumentLocale:'en', axis:'baseline',
  topics:['meaning','personality'], moodAffinities:[], categoryAffinities:['personality'],
  questionCount:21, durationMinutes:6, testStyle:'professional', testLength:'medium',
  suggestedRepeatDays:null, cooldownDays:30, startable:true, access:'account', rightsStatus:'cleared',
  registrationRequired:true, guestEligible:false, starterEligible:false, free:true, explicitOptIn:true,
  analysisAxes:[], responseDisplay:'labels-only',
  title:{en:'Human Values Scale — ESS8 / PVQ21',ru:'Ценностные приоритеты — ESS8 / PVQ21 · EN',es:'Prioridades de valores — ESS8 / PVQ21 · EN'},
  description:{
    en:'Twenty-one portraits from ESS Round 8. Ten relative value priorities centered on your own overall mean, without a good/bad total or population ranking.',
    ru:'21 описание человека из ESS Round 8. Десять относительных приоритетов с вычитанием вашего общего среднего; без общей оценки личности и сравнения с популяцией.',
    es:'Veintiún retratos de ESS Round 8. Diez prioridades relativas, centradas en la media personal, sin puntuación de bondad ni clasificación poblacional.',
  },
}])

export const NATIVE_PVQ21_ESS8_INTERPRETATION_ROWS = deepFreeze([
  ['pvq-21','meaning',
    'Recall a recent choice between two values that both mattered to you. The profile describes relative priorities; no value or score needs to be maximised.',
    'Вспомните недавний выбор между двумя важными для вас ценностями. Профиль описывает относительные приоритеты; ни одну ценность или балл не требуется максимизировать.'],
])

export const NATIVE_PVQ21_ESS8_DIMENSION_ROWS = deepFreeze([
  ['pvq-21','values.pvq21.self_direction','meaning','Self-direction','Самостоятельность',
    'Notice a choice involving independent thought or action, and which other value you weighed against it.',
    'Отметьте выбор, связанный с самостоятельностью мысли или действия, и ценность, с которой она конкурировала.'],
  ['pvq-21','values.pvq21.stimulation','meaning','Stimulation','Стимуляция',
    'Notice when novelty or challenge matters to you and what makes a familiar option preferable in another situation.',
    'Заметьте, когда вам важны новизна и вызов, а когда обстоятельства делают привычный вариант предпочтительнее.'],
  ['pvq-21','values.pvq21.hedonism','meaning','Hedonism','Гедонизм',
    'Consider a choice involving enjoyment and another priority, without judging either preference as morally better.',
    'Рассмотрите выбор между удовольствием и другим приоритетом, не оценивая ни одно предпочтение как нравственно лучшее.'],
  ['pvq-21','values.pvq21.achievement','meaning','Achievement','Достижение',
    'Recall when success or recognition influenced a decision and which competing consideration also mattered.',
    'Вспомните, когда успех или признание влияли на решение и какое другое соображение тоже было важным.'],
  ['pvq-21','values.pvq21.power','meaning','Power','Власть',
    'Notice how resources, influence or respect enter your decisions; a relative score does not establish behaviour or character.',
    'Заметьте роль ресурсов, влияния и уважения в ваших решениях; относительный балл не устанавливает поведение или качества характера.'],
  ['pvq-21','values.pvq21.security','meaning','Security','Безопасность',
    'Recall when safety or stability mattered in a choice and how you balanced it with another personally important value.',
    'Вспомните выбор, в котором были важны безопасность или устойчивость, и как вы учитывали другую значимую ценность.'],
  ['pvq-21','values.pvq21.conformity','meaning','Conformity','Конформность',
    'Notice a situation involving rules or others’ expectations and reflect on which other consideration shaped your choice.',
    'Отметьте ситуацию, связанную с правилами или ожиданиями окружающих, и другое соображение, повлиявшее на ваш выбор.'],
  ['pvq-21','values.pvq21.tradition','meaning','Tradition','Традиция',
    'Consider when customs or a modest way of life matter to you, and when another value takes priority.',
    'Рассмотрите, когда для вас важны обычаи или скромный образ жизни, а когда приоритет получает другая ценность.'],
  ['pvq-21','values.pvq21.benevolence','meaning','Benevolence','Благожелательность',
    'Recall a choice concerning people close to you and the other commitments you considered; the score is not a measure of goodness.',
    'Вспомните выбор, касавшийся близких людей, и другие обязательства, которые вы учитывали; балл не измеряет доброту человека.'],
  ['pvq-21','values.pvq21.universalism','meaning','Universalism','Универсализм',
    'Notice a choice involving equality, understanding others or care for nature and the competing priorities in that situation.',
    'Отметьте выбор, связанный с равенством, пониманием других или заботой о природе, и конкурирующие приоритеты в той ситуации.'],
])

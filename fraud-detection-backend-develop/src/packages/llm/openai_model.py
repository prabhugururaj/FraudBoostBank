from typing import Any
from openai import AsyncOpenAI
from openai.types.responses import Response

from src.common.settings import Settings


settings = Settings()

class OpenAIModel():
    
    def __init__(self):
        self.model = self.load()
        self.model_name = settings.MODEL_NAME

    def load(self) -> AsyncOpenAI:
        return AsyncOpenAI(
            base_url=settings.OPENAI_BASE_URL, api_key=settings.OPENAI_API_KEY
        )

    async def group_explanation(self, group: dict) -> str:

        prompt = f"""
            You are an AI assistant that explains fraud detection rules.
            We are analyzing a group condition at step {group['step_number']} with operator {group['group']}.
            The group’s final result was: {group['result']}.

            This group contains the following children steps:
            {group["children"]}

            Each child includes:

                Step ("step_number"): sequential number of evaluation (execution order) 

                Type ("type"): evaluation source (COLUMN, MODELS, AI_AGENT, THIRD_PARTY, OR/AND)

                Field ("field"): the field or model/API being evaluated

                Operator ("operator"): comparison operator (EQUAL, MORE, LESS, LIKE, IN, IS, etc.)

                Expected ("expected"): the expected/threshold value defined by the rule

                Actual ("actual"): the actual observed value

                Result ("result"): outcome of evaluation (True/False)

                Agent Reason ("agent_reason"): explanation from fraud detection agent (AI)

                Machine Learning Score ("ml_risk_score"): fraud probability (0–1) returned by ML model

            Rules for explanation:

                If Type = 'models' → focus on (Expected, Operator, Result, Machine Learning Score). Give a short explanation.

                If Type = 'AI' → focus on (Agent Reason, Result). Give a short explanation.

                Otherwise → focus on (Expected, Operator, Actual, Result).

            Your task:

                Review each child step and provide a concise explanation of its outcome.

                Summarize all child evaluations.

                Clearly explain in natural language why the overall group condition resulted in {group['result']}, based on the children’s outcomes.
        """

        response: Response = await self.model.responses.create(
            model=self.model_name,
            input = prompt
        )

        return response.output_text
    
    
    async def complete(self, step: dict) -> str:
        prompt = f"""
            Explain this fraud detection rule evaluation in simple English:

            Step: {step.get("step_number")}
            Type: {step.get("type")}
            Field: {step.get("field")}
            Operator: {step.get("operator")}
            Expected: {step.get("expected")}
            Actual: {step.get("actual")}
            Machine Learning Score: {step.get("ml_risk_score")}
            Agent Reason: {step.get("agent_reason")} 
            Result: {step.get("result")}

            Description for these fileds above: 
                - Step: "The sequential number of this evaluation step, showing the order of execution.",
                - Type: "The source or evaluation type. Can be: COLUMN (direct field check), MODELS (ML model evaluation), AI_AGENT (LLM-based reasoning), THIRD_PARTY (external API check), OR/AND (logical combination).",
                - Field: "The specific field being checked in this step. For COLUMN it is a transaction field; for MODELS it is the model name; for THIRD_PARTY it is the API response field.",
                - Operator: "The logical or mathematical operator applied for comparison (EQUAL, MORE, LESS, LIKE, IN, IS, etc.).",
                - Expected: "The expected or threshold value defined by the rule (actually what user expected).",
                - Actual: "The actual value obtained from the transaction, ML model, or third-party API.",
                - Result: "The evaluation outcome of this step. True if the condition is satisfied, False otherwise.",
                - Agent Reason: "A reason explanation is returned from a fraud detection agent",
                - Machine Learning Score: "The fraud probability score returned by the ML model (between 0 and 1). Used when type = MODELS or sometimes referenced by AI_AGENT.",

            You MUST consider:
                - if type is 'models', You only care about four fields (Expected (expected threshold value in this case), Operator, Result, Machine Learning Score (output threshold from ML moldel)). Based on these fields, please give a short explanation
                - if type is 'AI', You only consider tow fields (Agent Reason, Result). Based on (Agent Reason, Result) fields, please give a short explanation
                - else you consider these fields (Expected, Operator, Result, Actual)

            Give a short, clear explanation
            Just return directly explanation, no needs: "Explanation: **Explanation:**\n\nIn Step 2...", "Here’s a simple explanation for this fraud detection rule evaluation..." or something like that

        """

        response: Response = await self.model.responses.create(
            model=self.model_name,
            input = prompt
        )

        return response.output_text



    
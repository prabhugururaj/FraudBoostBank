# from src.summarize_case_agent import graph



# state_input = {
#     "transaction": {
#             "trans_date_trans_time": "2025-06-10T16:00:01",
#             "cc_num": "2703186189652095",
#             "merchant": "FoodMart Express",
#             "category": "groceries",
#             "amt": 20099.5,
#             "first": "Jennifer",
#             "last": "Banks",
#             "gender": "F",
#             "street": "561 Perry Cove",
#             "city": "Moravian Falls",
#             "state": "NC",
#             "zip": "28654",
#             "lat": 36.0788,
#             "long": -81.1781,
#             "city_pop": 3495,
#             "job": "Psychologist, counselling",
#             "dob": "1988-03-09T00:00:00",
#             "trans_num": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
#             "unix_time": 1741000000,
#             "merch_lat": 36.0820,
#             "merch_long": -81.1800,
#             "merch_zipcode": "28654"
#         },
#     "rules": {
#             "OR": [
#                 {
#                     "field": "amt",
#                     "operator": "MORE",
#                     "value": 1000,
#                     "type": "column"
#                 },
#                 {
#                     "field": "xgboost",
#                     "operator": "MORE",
#                     "value": "0.5",
#                     "type": "models"
#                 }
#             ]
#         },
#     "ml": {
#         "fraud_score": 0.89,
#         'shap_explanation': [
#             {
#                 "feature": "cc_num",
#                 "value": "string",
#                 "shap_value": -0.14974114298820496
#             },
#             {
#                 "feature": "merchant",
#                 "value": "string",
#                 "shap_value": 0.13990624248981476
#             },
#             {
#                 "feature": "category",
#                 "value": "string",
#                 "shap_value": -0.8768711090087891
#             },
#             {
#                 "feature": "amt",
#                 "value": "0.0",
#                 "shap_value": -4.775102615356445
#             },
#             {
#                 "feature": "gender",
#                 "value": "string",
#                 "shap_value": -0.47307491302490234
#             },
#             {
#                 "feature": "lat",
#                 "value": "0.0",
#                 "shap_value": -0.7483886480331421
#             },
#             {
#                 "feature": "long",
#                 "value": "0.0",
#                 "shap_value": -0.11862935870885849
#             },
#             {
#                 "feature": "city_pop",
#                 "value": "0",
#                 "shap_value": 0.11577081680297852
#             },
#             {
#                 "feature": "job",
#                 "value": "string",
#                 "shap_value": -0.7921462059020996
#             },
#             {
#                 "feature": "merch_lat",
#                 "value": "0.0",
#                 "shap_value": -0.4567338526248932
#             },
#             {
#                 "feature": "merch_long",
#                 "value": "0.0",
#                 "shap_value": 0.3855842053890228
#             },
#             {
#                 "feature": "trans_year",
#                 "value": "2025",
#                 "shap_value": -0.7594348788261414
#             },
#             {
#                 "feature": "trans_month",
#                 "value": "6",
#                 "shap_value": -0.5715413689613342
#             },
#             {
#                 "feature": "trans_day",
#                 "value": "26",
#                 "shap_value": -0.6524152159690857
#             },
#             {
#                 "feature": "trans_season",
#                 "value": "3",
#                 "shap_value": -0.12205415964126587
#             },
#             {
#                 "feature": "trans_weekday",
#                 "value": "3",
#                 "shap_value": -0.8377764821052551
#             },
#             {
#                 "feature": "trans_hour",
#                 "value": "4",
#                 "shap_value": -0.4898911714553833
#             },
#             {
#                 "feature": "trans_minute",
#                 "value": "29",
#                 "shap_value": -1.1168711185455322
#             },
#             {
#                 "feature": "trans_second",
#                 "value": "28",
#                 "shap_value": -0.7400474548339844
#             },
#             {
#                 "feature": "card_holder_age",
#                 "value": "0",
#                 "shap_value": -0.8776983022689819
#             },
#             {
#                 "feature": "distance",
#                 "value": "0.0",
#                 "shap_value": -0.5883153676986694
#             }
#         ]
    
#     },
#     "ai_agent": None
# }

# state = graph.invoke(state_input)
# print(state["result"])


PROMPT = """
sdsfs
{custom_rule}
"""
print(PROMPT.format(custom_rule="ahihi"))
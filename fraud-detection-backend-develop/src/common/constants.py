from datetime import datetime


BAD_REQUEST_MESSAGE = "Bad Request"

FIELD_REQUIRED = "{} is required"
FIELD_INVALID = "{} is invalid"
ALREADY_IN_USED = "{} is already in used"
EMAIL_IS_EXIST = "Email already exists"
EMAIL_MAX_LENGTH = "Your email must not exceed 320 characters"
EMAIL_IS_INCORRECT = "Wrong email, please try again"
INVALID_AUTHORIZATION = "Invalid authentication credentials"
EXPIRED_TOKEN = "Token is expired"
INVALID_ACCESS_TOKEN = "Not authenticated"
PERMISSION_DENIED = "Permission denied"
USER_NOT_FOUND = "User isn't exist"
TRANSACTION_NOT_FOUND = "Transaction isn't exist"
EMAIL_INVALID = "Invalid email. Please try again"
INCORRECT_PASSWORD = "Your password is incorrect."
EMAIL_OR_PASSWORD_IS_INCORRECT = "Your email or password is incorrect."

PASSWORD_REGEX = (
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?="
    r".*[@#$!%^*?&[\]{}`'\"\\/_\-+=<,>.?|"
    r"~:;()])[A-Za-z\d@#$!%^*?&[\]{}`'\"\\\/_\-+=<,>.?|~:;()]{8,128}$"
)

USER_NAME_REGEX = r'^[A-Za-z0-9]+$'
NAME_REGEX = r'^[A-Za-z0-9-_]+$'

FIELDS = {
    "email": "Email",
    "password": "Password",
}

DEFAULT_PAGE_SIZE = 10
MAX_ID=1000000
MAX_INT_PAGE=100


SQL_TYPE_TO_JS_TYPE = {
  "VARCHAR": "string",
  "TEXT": "string",
  "CHAR": "string",
  "INTEGER": "number",
  "BIGINT": "number",
  "SMALLINT": "number",
  "FLOAT": "number",
  "DOUBLE PRECISION": "number",
  "NUMERIC": "number",
  "DECIMAL": "number",
  "BOOLEAN": "boolean",
  "DATE": "Date",
  "TIMESTAMP": "Date"
}


NOW = datetime.utcnow()
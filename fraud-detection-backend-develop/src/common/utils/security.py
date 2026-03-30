import hashlib
import hmac


def generate_signature(secret_key, message):
    return hmac.new(secret_key.encode(), message.encode(), hashlib.sha256).hexdigest()

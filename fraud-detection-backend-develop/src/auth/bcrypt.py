import bcrypt


class Bcrypt:
    @staticmethod
    def hash_password(password: str) -> str:
        password: str = password.encode("utf-8")
        return bcrypt.hashpw(password, bcrypt.gensalt()).decode()

    @staticmethod
    def verify_password(password: str, hashed_password: str) -> bool:
        password: str = password.encode("utf-8")
        hashed_password: str = hashed_password.encode("utf-8")
        return bcrypt.checkpw(password, hashed_password)

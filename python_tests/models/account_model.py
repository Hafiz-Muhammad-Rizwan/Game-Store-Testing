from dataclasses import dataclass


@dataclass
class Account:
    name: str
    email: str
    password: str
    role: str = 'User'


def admin_account(): return Account('Admin', 'admin@example.test', 'correct-horse', 'Admin')
def player_account(): return Account('Player One', 'player@example.test', 'secure-password')

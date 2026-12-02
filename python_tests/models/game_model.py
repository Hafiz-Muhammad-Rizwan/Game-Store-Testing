from dataclasses import dataclass


@dataclass
class Game:
    id: int
    name: str
    genre: str
    price: float
    image: str = '/Game21.jpg'
    quantity: int = 1


def shadow_blade(): return Game(1, 'Shadow Blade', 'Action', 29.99)

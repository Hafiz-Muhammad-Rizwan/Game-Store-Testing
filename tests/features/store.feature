Feature: Game store discovery

  @smoke @store
  Scenario Outline: Find games by a search term
    Given I am viewing the game store
    When I search for "<term>"
    Then I see the game "<game>"

    Examples:
      | term   | game         |
      | Shadow | Shadow Blade |
      | Pixel  | Pixel Racer  |

  @store
  Scenario: Filter games by genre
    Given I am viewing the game store
    When I choose the "RPG" genre
    Then I see the game "Magic Realms"

  @store
  Scenario: Add a game to my cart
    Given I am viewing the game store
    When I add "Shadow Blade" to my cart
    Then I am told "Shadow Blade added to cart"

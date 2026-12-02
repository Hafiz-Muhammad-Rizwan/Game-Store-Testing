Feature: Game store discovery

  @smoke
  Scenario Outline: Find games by a search term
    Given I am viewing the game store
    When I search for "<term>"
    Then I see the game "<game>"

    Examples:
      | term   | game         |
      | Shadow | Shadow Blade |
      | Pixel  | Pixel Racer  |

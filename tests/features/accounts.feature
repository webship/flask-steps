# The app's own register and sign-in forms, its flash messages, and who it says is signed in. The demo starts with no
# account: the suite registers its own (their passwords from the environment).
Feature: Accounts of the web app
  An account signs in and out through the app's forms; a name taken, a wrong password and an unknown name are refused
  in the app's own words.

  Background:
    Given the web app has the account "tester"

  Scenario: Signed in, then out
    Given I am signed in to the web app as "tester"
    Then I should be signed in to the web app as "tester"
    When I sign out of the web app
    Then I should not be signed in to the web app

  Scenario: A name already taken
    When I register on the web app as "tester"
    Then the web app should say "User webship-tester is already registered."

  Scenario: A wrong password, and a name the app does not know
    When I try to sign in to the web app as "webship-tester" with the password "not-the-password"
    Then the web app should say "Incorrect password."
    And I should not be signed in to the web app
    When I try to sign in to the web app as "webship-nobody" with the password "whatever"
    Then the web app should say "Incorrect username."

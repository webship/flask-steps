# Each scenario fails at its last step by design. They change nothing on the demo but the accounts the suite has.
@must-fail
Feature: The web app, asserted wrong
  Each scenario asserts something about the web app that is not true, at its last step.

  Scenario: An account the run does not have
    Fails with: The account "nobody" is not in worldParameters.users.
    Given I am signed in to the web app as "nobody"

  Scenario: Another flash message
    Fails with: Expected the web app to say "Incorrect username.", but it says something else.
    When I try to sign in to the web app as "webship-tester" with the password "not-the-password"
    Then the web app should say "Incorrect username."

  Scenario: Signed in, taken for signed out
    Fails with: Expected no account to be signed in to the web app, but the page has its "Log Out" link.
    Given the web app has the account "tester"
    And I am signed in to the web app as "tester"
    Then I should not be signed in to the web app

  Scenario: A post the app does not have
    Fails with: Expected the web app to list the post "No such post", but it does not.
    Then the post "No such post" should be listed

  Scenario: Another status
    Fails with: Expected the web app to answer 403 "Forbidden", but it answered 404
    When I go to "/webship-no-such-page"
    Then the web app should answer 403 "Forbidden"

  Scenario: Another explanation
    Fails with: Expected the web app to explain "Post id 998 doesn't exist.", but its page does not.
    Given the web app has the account "tester"
    And I am signed in to the web app as "tester"
    When I go to "/999/update"
    Then the web app should explain "Post id 998 doesn't exist."

  Scenario: A page that needs no account
    Fails with: Expected the web app to send the browser to its sign-in form (/auth/login), but it is at /.
    When I go to "/"
    Then the web app should send me to its sign-in form

  Scenario: A flag the cookie does not have
    Fails with: Expected the web app's session cookie to be Secure, but it is not.
    Given the web app has the account "tester"
    And I am signed in to the web app as "tester"
    Then the web app's session cookie should be Secure

  Scenario: A SameSite the cookie does not have
    Fails with: Expected the web app's session cookie to have SameSite "Strict", but it has none.
    Given the web app has the account "tester"
    And I am signed in to the web app as "tester"
    Then the web app's session cookie should have SameSite "Strict"

  Scenario: Another JSON error
    Fails with: Expected the web app to have answered GET /api/posts/999 with 404 and the error "Post 9 not found.", but it answered 404 with the error "Post 999 not found."
    Given the API base URL is "/"
    When I send a GET request to "/api/posts/999"
    Then the web app should have answered 404 with the error "Post 9 not found."

  Scenario: Another count
    Fails with: Expected the web app's answer to GET /api/posts to list 1 "posts", but it lists 0.
    Given the API base URL is "/"
    When I send a GET request to "/api/posts"
    Then the web app's answer should list 1 "posts"

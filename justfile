# Validate apps.json and run the tests
ci:
    node scripts/validate.js
    node --test test/*.js

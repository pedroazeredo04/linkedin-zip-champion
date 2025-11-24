# Linkedin ZIP Champion

This project was done as a proof of concept, after a discussion I had with a friend about solving linkedin games automatically.

## Implementation

In order to solve the Puzzle, a modified backtracking algorithm was used. I got heavy inspiration from these three sources:
- [Beating LinkedIn’s Zip puzzle in C++ — A Deep dive in Optimized Search](https://medium.com/@ashwin5059198/beating-linkedins-zip-puzzle-in-c-a-deep-dive-in-optimized-search-99523797adde)
- [Linkedin Zip Puzzle Solver (Python)](https://medium.com/@mvenkatashivaditya/linkedin-zip-puzzle-solver-python-953be08daab3)
- [Backtracking (Think Like a Programmer)](https://www.youtube.com/watch?v=gBC_Fd8EE8A)

The program gets the state of the board from Linkedin HTML and tries to solve it with the described algorithm. Afterwards, it draws the solution on screen with arrow keys. The functions to read the state of the website and to draw the solution on the website were made using generative AI.

## How to use

1. Open Chrome.
2. Go to chrome://extensions.
3. Turn on Developer mode (top right).
4. Click “Load unpacked”.
5. Select your linkedin-game-helper/ folder.

### Disclaimer

This project is a personal, educational proof-of-concept and is not affiliated with, endorsed by, or supported by LinkedIn in any way.
It automates interactions with the LinkedIn Zip puzzle and may violate LinkedIn’s Terms of Service if used on their live site.
Use it recreationally and at your own risk, and do not use it to gain any unfair advantage or to harass, spam, or otherwise abuse the platform.

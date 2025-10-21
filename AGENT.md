I want to fork a mini game from chiikawa-pocket game. This game's basic view describe below:
1. A scrollable land from bottom to top.
2. The land divided by 6x7 grids.
3. Each grid cell have 3 basic state: empty, tender grass and deep grass.
3.1 Empty cell can't do nothong
3.2 tender grass cell tap once become empty
3.3 deep grass cell tap 1st become tender grass, then tap 2nd become empty.
4. Each grid cell may have a mask state:
4.1 If the cell is masked, it catnot be digged.
4.2 If the cell is not masked and have grass, when it dig to empty, it's around 8 cells will be unmasked.
5. Each grid who have grass could have a certain probability of producing props, when dig this cell, get the prop.
6. There are many types of props, and each type of prop has corresponding functions.
7. Dig the cell will consumes energy.
8. There is a scoreboard to record how many meters you have dug and how many props you have obtained.
That's the bulk of the game.
Now let's start implementing it step by step, starting with the most basic parts:
Points 1-2, draw the basic grid layout, and place in the middle of the page.

Now, we should improve the scroll land logic, if the bottom line have empty cell, the land should scroll up immediatly untill the bottom line have no empty cell.

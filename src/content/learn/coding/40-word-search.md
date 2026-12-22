---
title: Word Search
group: 7
level: Medium
link: https://leetcode.com/problems/word-search/
---

You’re given a grid of letters and a word. Can you spell the word by moving from cell to neighbouring cell, up, down, left or right, without using any cell twice?

```text
A B C E
S F C S      "ABCCED"  →  True
A D E E      "SEE"     →  True
             "ABCB"    →  False
```

## Understand the problem

*What is the condition?* The next letter must be in a cell that touches the current one, and no cell can be used twice in the same word.

> Why is “ABCB” impossible? What would a careless program do?

After A, B, C you need another B. There’s one right next to you, and you’re not allowed it, because you’ve just been there. A careless program would step back and declare victory.

*What’s wanted?* Yes or no. So we can stop at the first success.

## Devise a plan

How would you do it with a pencil in a puzzle book? Find a cell with the first letter. Put your pencil on it. Look around for the second letter. If there is one, move there and look for the third. If you get stuck, go back one step and try another direction. If you’re stuck at the beginning, look for another place to start.

Going back is the part to think through. You’re drawing a line behind you so you won’t cross your own path. When you retreat, you rub out the bit you’re leaving, because a different route might need that cell.

> Compare this with Number of Islands, where you painted cells and never rubbed anything out. Why was that right there and wrong here?

There, being visited was a permanent fact: the cell belongs to this island, full stop. Here, “used” only means used *by the path I’m on right now*. Abandon the path and its cells are free again.

## Carry it out

```python
def exist(board, word):
    rows, cols = len(board), len(board[0])

    def spell(r, c, i):
        if i == len(word):
            return True
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[i]:
            return False
        board[r][c] = "#"
        found = (spell(r + 1, c, i + 1) or spell(r - 1, c, i + 1)
                 or spell(r, c + 1, i + 1) or spell(r, c - 1, i + 1))
        board[r][c] = word[i]
        return found

    return any(spell(r, c, 0) for r in range(rows) for c in range(cols))
```

`spell(r, c, i)` answers one question: can the word from letter i onwards be spelled starting at this cell?

Success is checked before anything else. When all the letters are placed we may be standing off the grid, and it doesn’t matter.

The `#` is the pencil line. No letter equals it, so a used cell fails the same comparison as a wrong letter, and we don’t need a separate check. Then `board[r][c] = word[i]` rubs it out, and since the cell matched, we know which letter was there.

`or` stops at the first True. So does `any`.

## Look back

A single cell with a one-letter word works: match, then the next call sees that the word is finished.

Every cell can be a start. From there you have up to four directions for the first step, and three for the others, because you never go straight back. So O(cells × 3^length). It sounds dreadful, and most paths die at the second letter.

*Could you save time cheaply?* Two easy checks. If the grid doesn’t have enough of some letter, answer False before you begin. And if the last letter is rarer in the grid than the first, search for the word backwards. A path reads the same in both directions, and starting from the rare end means fewer starts.

You did Subsets with a bag and Combination Sum with a basket. This is the same beat on a map: take a step, explore, take it back.

**What people call it:** backtracking on a grid.

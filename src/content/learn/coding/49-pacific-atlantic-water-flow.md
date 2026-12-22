---
title: Pacific Atlantic Water Flow
group: 9
level: Medium
link: https://leetcode.com/problems/pacific-atlantic-water-flow/
---

An island is a grid of heights. The Pacific touches its top and left edges, the Atlantic its bottom and right edges. Rain can flow from a cell to a neighbour up, down, left or right if the neighbour is the same height or lower. From an edge cell it can flow into the ocean there. Which cells can send water to both oceans?

```text
      Pacific
    1 2 2 3 5
    3 2 3 4 4
    2 4 5 3 1
    6 7 1 4 5
    5 1 1 2 4
         Atlantic

→  [0,4] [1,3] [1,4] [2,2] [3,0] [3,1] [4,0]
```

## Understand the problem

*What’s wanted?* A list of cells. *What’s the condition?* Each has a downhill (or level) route to the top or left edge, and another to the bottom or right.

The two routes may be completely different. Water isn’t choosing one.

> Take the 5 in the middle, row 2, column 2. Find its route to each ocean.

Up through 3 and 2 to the Pacific. Down through 1, 1 to the Atlantic. Now try to do that for all 25 cells and feel your enthusiasm fade.

## Devise a plan

The direct plan: from every cell, let the water run and see where it gets to. Each run may cover most of the island, and there’s one run per cell. That’s O(cells²), and the runs cover the same ground again and again.

*Start from what is required.* Pólya calls it working backwards, and says it’s an old Greek trick. We want cells that reach the ocean. So stand *in the ocean* and ask which cells can reach you.

Put on a wetsuit and climb out of the Pacific. You can step onto any cell of the top row or left column. From there, water flowed down to you, so to trace it back, you go up, or stay level. Keep climbing and mark each cell you can get to. Those are exactly the cells whose rain ends up in the Pacific.

> Then what?

Do it again from the Atlantic. Cells with both marks are the answer. Two walks, not one per cell.

## Carry it out

```python
def pacific_atlantic(heights):
    rows, cols = len(heights), len(heights[0])

    def climb_from(shore):
        wet = set(shore)
        todo = list(shore)
        while todo:
            r, c = todo.pop()
            for nr, nc in (r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1):
                if (0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in wet
                        and heights[nr][nc] >= heights[r][c]):
                    wet.add((nr, nc))
                    todo.append((nr, nc))
        return wet

    pacific = climb_from([(0, c) for c in range(cols)] + [(r, 0) for r in range(rows)])
    atlantic = climb_from([(rows - 1, c) for c in range(cols)] + [(r, cols - 1) for r in range(rows)])
    return [list(cell) for cell in sorted(pacific & atlantic)]
```

The comparison is `>=`, the reverse of how water flows, because we’re walking against it. If your answer is strange, look here first.

We begin from the entire shore at once, as with the rotten oranges.

## Look back

The top-right and bottom-left corners touch both oceans, so they’re always in the answer. If yours is missing one, something’s wrong. It’s a quick test that works on any input. On a perfectly flat island, every cell qualifies.

Each walk visits a cell at most once: O(rows × cols) time and space.

*When should you turn a problem round?* When there are many starting points and few destinations. A thousand customers and one warehouse: search from the warehouse. The number of searches depends on the side you start from, so start from the small one.

**What people call it:** graph search from the destination, or reverse flood fill.

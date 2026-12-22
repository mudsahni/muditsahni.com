---
title: Binary Tree Level Order Traversal
group: 4
level: Medium
link: https://leetcode.com/problems/binary-tree-level-order-traversal/
---

Given the root of a binary tree, return its values one level at a time, each level from left to right, as a list of lists.

```text
    3
   / \
  9  20        →  [[3], [9, 20], [15, 7]]
    /  \
   15   7
```

## Understand the problem

*What’s wanted?* The values, and also the boundaries between levels. `[3, 9, 20, 15, 7]` in one flat list would be easier and is not what they asked for.

> The 9 and the 20 are neighbours in the output. How are they connected in the tree? What about the 15 and a child of 9, if it had one?

They aren’t connected at all, except through their relatives. If you follow the pointers downwards, you’ll go deep into one branch long before you’ve seen the other. The order we want cuts across the way the tree is built.

## Devise a plan

Think of a fire drill in an office block, clearing one floor at a time. Everybody on the third floor walks past you, and as each person goes by you ask them who works for them, one floor down, and write the names on a fresh sheet. When the floor is empty, the sheet holds everyone on the next floor, in the right order. Turn the page.

So we only ever deal with one floor and one fresh sheet. The left-to-right order takes care of itself, because we ask people in order and note the left child before the right.

> When do you stop?

When you turn the page and it’s blank.

## Carry it out

```python
def level_order(root):
    levels = []
    floor = [root] if root else []
    while floor:
        levels.append([node.val for node in floor])
        floor = [child
                 for node in floor
                 for child in (node.left, node.right)
                 if child]
    return levels
```

If this level is complete and in order, so is the next, because each node on it has exactly one parent, we visit all the parents, and we visit them from left to right.

You’ll more often see this written with a queue: put the root in, take nodes from the front, add their children at the back, and count how many are in the queue at the start of each round so you know where a level ends. It’s the same thing. The two-sheet version just makes the boundary impossible to miss.

```python
from collections import deque

def level_order_queue(root):
    levels, queue = [], deque([root] if root else [])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            queue.extend(child for child in (node.left, node.right) if child)
        levels.append(level)
    return levels
```

If you use a queue, use `deque`. Taking from the front of an ordinary list shuffles everything else along by one, every time.

## Look back

An empty tree gives `[]`, and not `[[]]`. The `if root` at the start is there for that.

Each node is handled once: O(n). The memory is the widest floor, which in a full tree is the bottom one, about half of all nodes.

*Where else would this work?* Small changes give you a view of the tree from the right-hand side (keep the last of each floor), a zigzag order (flip every other floor) or the shallowest leaf (stop at the first one).

And there’s a bigger use. Floor one is everything one step away. Floor two is everything two steps away. The first time you meet something, you’ve met it by a shortest route. It’s a fact about trees today, and it stays true on maps, grids and social networks.

**What people call it:** breadth-first search, level by level.

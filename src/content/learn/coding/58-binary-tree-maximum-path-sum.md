---
title: Binary Tree Maximum Path Sum
group: 10
level: Hard
link: https://leetcode.com/problems/binary-tree-maximum-path-sum/
---

A path in a binary tree is a chain of connected nodes that visits none of them twice. It can start and end anywhere, and doesn’t need to go through the root. Given a tree whose values may be negative, find the largest sum of any path. A path has at least one node.

```text
  1                 -10
 / \                /  \
2   3   →  6       9   20     →  42   (15 + 20 + 7)
                      /  \
                     15   7
```

## Understand the problem

*What shape can a path have?* It can climb, turn once, and go down. It can’t turn twice, because that would mean passing through some node again. So every path has a single highest node, where it turns.

> In the second tree, where’s the highest node of the best path? Why not go on up to the −10 and collect the 9?

It’s 20. Going up would mean leaving out one of its children, and paying 10 for the privilege.

*Is there a trap in the data?* If every value is negative, the best path is a single node, the least bad one. A path can’t be empty, so the answer isn’t 0.

## Devise a plan

Every path has one highest node. So consider each node in turn and ask: *what’s the best path that turns at you?* The largest of those is the answer.

For a node, that’s its own value, plus the best chain going down on the left, plus the best chain going down on the right. And if a chain has a negative sum, leave it out. Nobody makes you take it.

So each node needs one number from each child: *the best chain that starts at you and goes down.*

> Now be careful. A node works out left + me + right. Can it report that number to its parent?

No. If the parent wants to extend the path through you, it comes in from above and can leave by *one* side. Going down both would be a fork, and a path doesn’t fork. So you report me + the better side.

There are two different numbers here. One is what you *offer to your parent*, with one side. The other is what you *enter in the competition*, with both. Mixing them up is how nearly everyone gets this wrong.

## Carry it out

```python
def max_path_sum(root):
    best = float("-inf")

    def chain(node):
        nonlocal best
        if not node:
            return 0
        left = max(0, chain(node.left))
        right = max(0, chain(node.right))
        best = max(best, left + node.val + right)
        return node.val + max(left, right)

    chain(root)
    return best
```

The two lines at the end are the two numbers: compete with both sides, report one.

`max(0, …)` is the freedom to leave a side out. And `best` starts at minus infinity and not zero, for the all-negative tree.

## Look back

A single node of −3: both sides 0, so −3 enters the competition and wins. The first tree: 2 + 1 + 3 = 6. In the second, 20 enters 42 and reports 35. The root enters 9 − 10 + 35 = 34, and loses.

Each node is visited once. O(n) time, O(h) space.

*Can you use the method for some other problem?* The longest path between any two nodes, called the diameter, is the same function with each node counting as 1. Checking whether a tree is balanced uses it too: report your height, and complain on the side if your two branches differ by too much.

It started with Maximum Depth, where what you computed and what you reported were the same thing. Here they came apart. When a tree problem feels slippery, write down two sentences before you code: “I tell my parent…” and “I keep for myself…”.

**What people call it:** tree recursion that returns one thing and records another.

---
title: Maximum Depth of Binary Tree
group: 2
level: Easy
link: https://leetcode.com/problems/maximum-depth-of-binary-tree/
---

Given the root of a binary tree, return its depth: the number of nodes on the longest path from the root down to a leaf. An empty tree has depth 0.

```text
    3
   / \
  9  20        →  3
    /  \
   15   7
```

## Understand the problem

*What is the unknown?* A length. Are we counting nodes or the lines between them? The statement says nodes, so a single lonely node has depth 1. Books disagree about this, so it’s worth ten seconds of asking.

> For the drawing above, point at the longest path. Is there only one?

There are two, 3-20-15 and 3-20-7, and it doesn’t matter. We want how long, not which.

## Devise a plan

You’re the CEO of a company and somebody asks how many levels there are in the organisation. You don’t get out of your chair. You ask each of your two deputies: “how many levels are there in your part, including you?” One says 1. The other says 2. The company has 3: the bigger answer, plus you.

The deputies do exactly the same with their own people. Someone with nobody below them gets silence on both sides, counts that as zero and reports 1.

*What did a node need to know?* Two numbers, one from each side. *What did it report upwards?* One number. If you can fill in those two blanks for a tree question, you’ve usually finished it.

> Say it as a formula before you open the next step.

## Carry it out

```python
def max_depth(root):
    if not root:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))
```

That’s it. The sentence “the bigger answer, plus me” and the code are nearly the same length.

The base case is an empty spot, and not a leaf. If you stop at leaves, you need extra checks for nodes with only one child. If you stop at nothing, a leaf works itself out: 1 + max(0, 0) = 1.

## Look back

*Check a lopsided tree.* A chain of three nodes, each with only a left child. The bottom one reports 1, the middle says 1 + max(1, 0) = 2, the top says 3. Right.

Every node is visited once: O(n). The calls stack up as deep as the tree, so space is O(h), where h is the height.

*Can you get it differently?* Go floor by floor. Collect everyone on the first level, then all their children, then all of *their* children, and count how many rounds you manage before the room is empty. Same O(n). It’s the better choice when the tree might be a very tall stick, and it’s a preview of a way of walking trees that you’ll need soon.

**What people call it:** tree recursion (depth-first search).

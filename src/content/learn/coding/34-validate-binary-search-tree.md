---
title: Validate Binary Search Tree
group: 6
level: Medium
link: https://leetcode.com/problems/validate-binary-search-tree/
---

Given the root of a binary tree, decide whether it’s a proper binary search tree: for every node, everything in its left branch is smaller, and everything in its right branch is larger.

```text
  2
 / \        →  True
1   3

    5
   / \
  4   6     →  False
     / \
    3   7
```

## Understand the problem

*What is the condition?* Read it once more and find the word that matters. It’s *everything*. Not “the left child is smaller”. Everything in the left branch.

> In the second tree, check each node against its own children only. Does anything look wrong?

4 < 5 < 6, fine. 3 < 6 < 7, fine. Every family is happy and the tree is still broken, because the 3 is on the right-hand side of the 5. Its parent has no complaint. Its grandparent does.

The check that only looks at children is the most popular wrong answer to this question. Now you know how to break it.

## Devise a plan

So a node has to satisfy all of its ancestors, not only its parent. Do we have to carry the whole family history down with us?

Follow the path to the 3. We start at 5 and go right, so from here on everything has to be above 5. We reach 6 and go left, so now everything has to be below 6 as well. By the time we arrive, the 3 needs to be between 5 and 6. It isn’t.

However long the path, the rules always boil down to two numbers, a floor and a ceiling. Going left lowers the ceiling to the current value. Going right raises the floor.

> What are the floor and ceiling for the root?

There aren’t any. Minus infinity and infinity will do.

## Carry it out

```python
def is_valid_bst(root, floor=float("-inf"), ceiling=float("inf")):
    if not root:
        return True
    if not floor < root.val < ceiling:
        return False
    return (is_valid_bst(root.left, floor, root.val)
            and is_valid_bst(root.right, root.val, ceiling))
```

Both comparisons are strict, because equal values aren’t allowed on either side. A tree with 2 at the top and 2 below it is not valid by this definition. Ask, as some books disagree.

## Look back

An empty tree is valid. A single node is valid.

Every node is checked once: O(n) time, O(h) space for the calls.

*Can you derive the result differently?* Yes, and it’s lovely. In a proper search tree, if you read left branch, then node, then right branch, the values come out in increasing order. So walk it that way and check that each value is larger than the last.

```python
def is_valid_bst_in_order(root):
    last = float("-inf")
    waiting = []
    while waiting or root:
        while root:
            waiting.append(root)
            root = root.left
        root = waiting.pop()
        if root.val <= last:
            return False
        last = root.val
        root = root.right
    return True
```

Remember that reading order. A search tree is a sorted list in disguise, and there’s at least one more problem here that’s easy once you’ve seen through it.

And if you ever feel tempted to check only a node and its children, think of that 3, sitting there perfectly happy with its parent.

**What people call it:** tree recursion with bounds, or in-order traversal.

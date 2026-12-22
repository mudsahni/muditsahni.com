---
title: Construct Binary Tree from Preorder and Inorder Traversal
group: 9
level: Medium
link: https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/
---

Someone walked a binary tree twice and wrote down the values, all different. **Preorder** writes a node, then its left branch, then its right. **Inorder** writes the left branch, then the node, then the right. Given both lists, rebuild the tree.

```text
preorder = [3, 9, 20, 15, 7]
inorder  = [9, 3, 15, 20, 7]

    3
   / \
  9  20
    /  \
   15   7
```

## Understand the problem

*What’s given?* Two descriptions of the same tree. *Is one of them enough?* Try it with just preorder `[1, 2]`. Is 2 the left child or the right? You can’t tell. Neither list does it alone, so each must hold something the other lacks.

> Look at the preorder list. Without knowing anything else, which value can you place for certain?

The first. Preorder writes the root before anything else. 3 is at the top.

## Devise a plan

Good, 3 is the root. *What do you want to know next?* Which nodes go left and which go right. Preorder won’t say. Look at inorder: `9, 3, 15, 20, 7`. It writes everything on the left before the root and everything on the right after it. So 9 is on the left, and 15, 20, 7 are on the right.

One list tells you *who* is the boss. The other tells you *who’s on which side*.

Now back to preorder. After the 3 come the left branch’s nodes, all of them, then the right branch’s. The left has one node, so `9` is the left branch in preorder, and `20, 15, 7` is the right.

> What do you have now?

Two smaller pairs of lists, each describing a smaller tree. The right one says preorder `20, 15, 7` and inorder `15, 20, 7`. It’s the same question. Who’s the boss? 20. Who’s on the left? 15. You can finish it.

## Carry it out

You could cut up the lists at each step, and it’s easy to read. It also copies them over and over and searches for the root each time, O(n²) in the worst case. Two small changes fix that: note in advance where each value sits in inorder, and pass around the ends of a range, not copies.

And preorder needs no range. It lists the roots in exactly the order in which we need them, if we build the left before the right. So just keep taking the next one.

```python
def build_tree(preorder, inorder):
    position = {val: i for i, val in enumerate(inorder)}
    next_root = iter(preorder)

    def build(lo, hi):
        if lo > hi:
            return None
        root = TreeNode(next(next_root))
        middle = position[root.val]
        root.left = build(lo, middle - 1)
        root.right = build(middle + 1, hi)
        return root

    return build(0, len(inorder) - 1)
```

`build(lo, hi)` means: build the tree whose nodes are in this part of inorder. An empty part is an empty tree.

The two lines that build left and right can’t be swapped. After a root, preorder gives the whole left branch, and if you build the right one first it will take nodes that aren’t its own.

## Look back

Check it by walking your result. Inorder on the tree you built should give back the inorder list. It’s a good way of testing without drawing anything, and you can offer it as a test in the interview.

Each node is made once with a dictionary lookup: O(n) time, O(n) space.

*Why did they have to be all different?* Because we find the root by its value. With two 3s, you wouldn’t know which one marks the split.

*Would other pairs do?* Postorder (left, right, node) with inorder works: the root is at the end, and you build from the back, right side first. Preorder with postorder doesn’t work in general, since neither says who’s on which side. When you’re handed two sources, ask what each one knows that the other doesn’t.

**What people call it:** recursive construction with an index map.

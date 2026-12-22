---
title: Valid Palindrome
group: 2
level: Easy
link: https://leetcode.com/problems/valid-palindrome/
---

Decide whether a string reads the same forwards and backwards once you ignore everything that isn’t a letter or a digit, and treat capitals and small letters as equal.

```text
"A man, a plan, a canal: Panama"  →  True
"race a car"                      →  False
" "                               →  True
```

## Understand the problem

*What is the condition?* Three things are bundled together: skip punctuation and spaces, ignore case, and read the same both ways.

The last example looks odd. After you throw out the space, there’s nothing left, and nothing reads the same in both directions. Agreeing on that now is cheaper than arguing with a failing test later.

Digits count, by the way. `"0P"` is not a palindrome. That one test has ruined many a good mood.

> Without reversing anything in your head, how would you check that “racecar” is a palindrome?

## Devise a plan

The direct plan: build a cleaned-up copy, reverse it, compare. Two lines, perfectly readable, O(n) time and O(n) extra memory. Offer it first.

Then notice how you checked “racecar”. You probably put a finger on each end. r and r, fine. a and a, fine. c and c. The fingers meet, done. You didn’t reverse anything.

A palindrome is a promise about pairs: first with last, second with second-last. So check the pairs. The moment one fails, you can stop.

> What should a finger do when it’s resting on a comma?

Slide along. It has nothing to say. Only when both fingers are on real characters do you compare.

## Carry it out

```python
def is_palindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if not s[left].isalnum():
            left += 1
        elif not s[right].isalnum():
            right -= 1
        elif s[left].lower() != s[right].lower():
            return False
        else:
            left += 1
            right -= 1
    return True
```

Each lap does one small thing: slide the left finger, slide the right finger, object, or move both in. People often write the skipping as two inner loops, and then have to guard each against running off the end. One decision per lap means the check at the top is the only guard you need.

When the fingers meet on a middle character there’s nothing to compare it with, so `<` is enough.

## Look back

Try `".,"`. The left finger slides until it meets the right, the loop ends, True. Consistent with the lonely space.

Every lap moves at least one finger inwards, so at most n laps. O(n) time, O(1) space, which is what we gained over the reversing version.

*Can you use the method elsewhere?* Two fingers starting at opposite ends and walking towards each other. It works when each comparison tells you for certain which finger can move. Today that was easy, since a matching pair is finished with. The interesting problems are the ones where you have to argue about which finger moves.

**What people call it:** two pointers.

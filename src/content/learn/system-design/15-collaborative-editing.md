---
title: Collaborative Editing
group: 8
---

*“Design Google Docs. Several people type in the same document at once, and everyone sees the same thing.”*

## Understand the problem

*What is the unknown?* How to combine changes made by people who hadn’t seen each other’s yet.

*What’s the condition?* Split it up.

- Your own typing appears instantly. No waiting for a server.
- When everybody stops typing, all screens show the same text.
- Nobody’s work silently disappears.
- It should make sense. The same nonsense on all screens would satisfy the first three.

Ask: plain text, rich text or drawings? How many at once? Do people work offline? Do we need history?

> The document says `CAT`. At the same instant, I insert an `S` at the end (position 3) and you delete the `C` (position 0). Send each other’s change as it stands. What does each of us see?

I have `CATS` and delete position 0: `ATS`. You have `AT` and insert at position 3, but your text only has two letters. Position 3 doesn’t exist any more, or, in a longer text, points at the wrong place. Our screens disagree. *That’s* the problem, all of it, in three letters.

Numbers: a million documents open at once, usually with two or three people, at most 100. Five changes a second per person who’s typing. The load is modest and splits by document. The difficulty is in the thinking.

## Devise a plan

*Could you avoid the problem?* Lock the document, one writer at a time. That’s how it was once done, and it’s why files are called `report_final_v2_REAL`. Lock each paragraph? Better, and still annoying. Say it, then go on.

*What’s the core?* A position means something only in relation to a certain version of the text. “Position 3” was true in my version. There are two ways to deal with it.

**Adjust the positions.** You deleted something before my spot, so my 3 should become a 2. Every change is adjusted for the changes it hadn’t seen. This is *operational transformation*, and Google Docs is built on it. It’s compact, and fiddly: each pair of operation types needs its own rule.

**Stop using positions.** Give every character its own permanent name, and say “insert S after the character named T-17”. Deleting the C doesn’t bother anyone, because T-17 is still T-17. These structures are called *CRDTs*. Changes can arrive in any order, and everyone ends up with the same thing. They work without a central server, and well offline. You pay by storing a name for each character, and by keeping deleted ones as ghosts for a while.

> We have a server that everyone’s connected to anyway. How does that make the first way easier?

The server decides the order. Whatever reaches it first is number 1. So a client never has to reconcile with five others, only with one stream: the server’s. That removes most of the horror.

There’s a third choice: ask whether you need any of this. Figma [describes](https://madebyevan.com/figma/how-figmas-multiplayer-technology-works/) how, for drawings, the server simply keeps the latest value for each property of each object. If two people change the colour of the same box at the same moment, one wins, and that’s fine. For text it isn’t. *Choose for your data.* Interviewers like hearing that the hardest machinery isn’t always called for.

I’ll take adjustment, with a central server, for text.

## Carry it out

```flow
Your browser -(change, based on v41)-> Document server (one per open document) -> Log of changes
Document server (one per open document) -(change as v42)-> Everyone else’s browser
Log of changes -(every few hundred)-> Snapshots
```

All traffic for a document goes to **one** process. It gives out the version numbers. Two people, one document, one referee.

The adjusting, for inserting and deleting single characters:

```python
def adjust(change, earlier):
    """Rewrite `change` so that it still means the same after `earlier` has happened."""
    if change is None or earlier is None:
        return change
    kind, at, *letter = change
    kind2, at2, *_ = earlier
    if kind2 == "insert" and at2 <= at:
        at += 1
    elif kind2 == "delete" and at2 < at:
        at -= 1
    elif kind2 == "delete" and at2 == at and kind == "delete":
        return None
    return (kind, at, *letter)

def apply(text, change):
    if change is None:
        return text
    kind, at, *letter = change
    return text[:at] + "".join(letter) + text[at + (kind == "delete"):]

class DocumentServer:
    def __init__(self, text=""):
        self.text, self.changes = text, []

    def receive(self, change, based_on):
        for earlier in self.changes[based_on:]:
            change = adjust(change, earlier)
        self.changes.append(change)
        self.text = apply(self.text, change)
        return len(self.changes), change
```

Go through the CAT example. Your delete arrives first and becomes version 1. My insert at 3 was based on version 0, so it’s adjusted: something before it vanished, and 3 becomes 2. `AT` turns into `ATS`. I meant “after the T”, and that’s where it went.

`None` is for when we both delete the same letter. The second delete has nothing left to do. Without this case it would eat the neighbour.

**On your screen**, your change shows immediately, before the server has said a word. Your browser keeps a list of changes that haven’t been confirmed. When someone else’s change arrives, adjust it for the unconfirmed ones, and adjust those for it. Send only one batch at a time and collect the rest while you wait. That keeps the bookkeeping bearable. And agree on ties: if two people insert at the same spot, the letter the server saw first goes on the left, on every screen.

**Saving.** The log of changes *is* the document. Now and then save a full copy, so that opening means loading the last copy plus a few changes. You get history and “who wrote this?” for nothing.

**Cursors and names** go over the same line and are never saved. If one gets lost, the next arrives in a moment.

## Look back

*How would you check it?* With machines, not by eye. Let three pretend users make thousands of random changes with random delays, and check that all the texts are equal in the end. Rare orderings are where these things break, and people don’t test them by hand. Suggest it early on.

- **The document server dies.** Another takes the document over: load the snapshot, replay the log. Browsers reconnect, say which version they’re on, and resend what wasn’t confirmed. So changes need ids, or a resend doubles a letter.
- **Two servers both believe they own the document.** The nasty one. Now there are two referees. Each takeover gets a higher number, and the log refuses writes from a lower one.
- **Someone returns after a week on a boat.** Adjusting 10,000 changes is possible. Whether the result makes *sense* is a different matter. Show them both versions if they changed the same paragraph.
- **A meeting of 500 people opens the notes.** Nearly all are only reading. Give readers a separate, slightly delayed stream, and don’t send 500 cursors to 500 people.

**At ten times the load?** Documents are independent, so it’s more machines. The limit is a single very busy document, and the answer to that is a cap. Real products have one too.

**Adding it to an existing editor?** Start with everything going through the server and one writer per paragraph. Then turn on simultaneous editing for new documents. Convert the old ones when they’re next opened, and keep the original.

**What does it cost?** Little computing, since people type slowly. The logs grow longer than the texts they describe. Merge old changes into snapshots, and decide how much history is worth keeping.

*Look back.* It all came from noticing that “position 3” isn’t a fact. It’s a fact *about a version*. If a system with several writers confuses you, ask of each value: true according to whom, and as of when?

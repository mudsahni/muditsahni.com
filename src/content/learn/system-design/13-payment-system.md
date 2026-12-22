---
title: Payment System
group: 7
---

*“Design the payment system for an online shop. Customers pay by card, sellers get paid out. We use an outside provider for the cards.”*

## Understand the problem

*What is the unknown?* We aren’t moving money. The banks do that. We keep track of who owes what to whom, and we have to be right even when messages get lost.

*What’s the condition?*

- Never charge twice.
- Never lose a payment that was made.
- Be able to explain every cent, years later, to somebody with a clipboard.

Ask about size, too: how many payments a day, which countries and currencies, refunds, and how quickly sellers are paid.

> We ask the provider to charge a card. Thirty seconds pass, and there’s no answer. Was the customer charged?

We don’t know. *We can’t know, from here.* It isn’t “it failed”. There are three possible outcomes for a payment, not two: yes, no, and don’t know. Most bugs in payment systems come from code that has only heard of the first two.

Numbers: a million payments a day is 12 a second. A single database could do it in its sleep. If you begin by drawing shards, you’ve misread the question.

## Devise a plan

*Try the simple plan and see where it hurts.* Customer presses Pay. We call the provider, it says yes, we write “paid” in our database.

Kill the program between the last two. The card’s been charged and we know nothing about it. The customer tries again. Two charges.

> What if you write to the database *before* calling the provider?

Better. Write down “about to charge order 8841”, and then call. If we die, there’s a trace. When we come back we find an unfinished line, and we can ask the provider: “what happened to 8841?” So **write down your intention first, act second, note the result third.**

That needs one thing: the provider has to recognise 8841. So send an *idempotency key* with the request. If they see the same key again, they don’t charge again. They repeat their first answer. Stripe has [a very readable article](https://stripe.com/blog/idempotency) about this. Now “don’t know” has a cure: ask again with the same key, as often as you like.

And our own API should do the same for *our* customers, whose phones lose signal in lifts.

**Now the clipboard.** How should we store money? A column called `balance` that goes up and down? When it’s wrong, and one day it will be, you’ll have a wrong number and no story.

Accountants solved this some 500 years ago. Never change a number. Add lines. And every movement has two sides: what leaves one account arrives in another. If a customer pays 1,000, then *customer −1,000* and *seller +950* and *our fee +50*. The lines of each movement add up to zero. Always. If the entire book doesn’t add up to zero, something’s broken, and you know it the same day.

## Carry it out

```flow
Shop -(pay, key)-> Payment service -> Payments (state) + Ledger
Payment service -(charge, same key)-> Card provider
Card provider -(webhook: succeeded)-> Payment service
Provider’s daily report -> Reconciliation -> Ledger
Ledger -> Payouts -> Seller’s bank
```

A payment moves through states: *created → sent → succeeded or failed*, and later perhaps *refunded*. Only certain steps are allowed. A webhook that says “succeeded” may arrive before the answer to our own call, or arrive twice, or a day late. With fixed states, a second “succeeded” changes nothing.

And here’s the book:

```python
class Ledger:
    def __init__(self):
        self.lines = []
        self.done = set()

    def record(self, key, movements):
        if key in self.done:
            return "already recorded"
        if sum(amount for _, amount in movements) != 0:
            raise ValueError("a movement must add up to zero")
        self.lines += [(key, account, amount) for account, amount in movements]
        self.done.add(key)
        return "recorded"

    def balance(self, account):
        return sum(amount for _, name, amount in self.lines if name == account)
```

The amounts are whole numbers of the smallest unit, paise or cents. Never decimals with floating point: in most languages 0.1 + 0.2 isn’t quite 0.3, and an auditor won’t find that charming. Store the currency next to every amount.

There’s no `update` and no `delete`. A refund is a new movement in the other direction. A correction is a new movement with a note. In a real database, the lines and the payment’s new state are written in one transaction, so that you can’t have one without the other. Balances are added up in advance for speed, but they can always be calculated again from the lines. The lines are the truth.

**Reconciliation.** Every day the provider sends a report with everything it did. Compare it with our book, line by line. It’s the second method, independent of the first, that Pólya keeps asking for. Three kinds of difference: they have it and we don’t (a lost message, add it), we have it and they don’t (serious, investigate), or the amounts differ (fees or currencies, usually). Put anything unexplained in an account called “suspense” with a person’s name next to it. It should be empty by Friday.

**Card numbers.** Don’t touch them. Let the provider’s form collect them and give you a token. What you’ve never had can’t be stolen from you, and the audit gets a great deal shorter.

## Look back

- **The provider is down.** Take the order, say “payment processing”, try again. Or use a second provider, but only after you’re *certain* that the first didn’t charge. Switching on a “don’t know” is the classic way to charge twice.
- **We crash in the middle.** A job looks for payments that have been “sent” for more than a few minutes, and asks the provider about each.
- **The same webhook ten times.** The key has been recorded. Nothing happens.
- **Somebody on the inside gets ideas.** Large payouts and manual corrections need two people. Lines can’t be changed, so there’s always a trace.

*Which would you give up, being up or being right?* For payments, being right. If the ledger can’t be written, stop taking money. That’s the opposite choice to the news feed, and you should say why: a late post annoys someone, and a wrong balance ends up in court.

**At ten times the load?** 120 a second. The lines pile up, so split them by account and archive old years. Our own fee account is touched by *every* payment and becomes a hot spot. Give it several sub-accounts and add them up.

**Moving from an old system?** Record everything in both, with the old in charge. Reconcile the two daily. Switch when they’ve agreed, to the cent, for a full month, month-end included. That’s when the odd things happen.

**What does it cost?** Next to the provider’s fees, the servers are free. A tenth of a percent off the fee is worth more than any optimisation, and so is every failed payment that you rescue with a sensible retry. Say it, because it shows you know where the money goes.

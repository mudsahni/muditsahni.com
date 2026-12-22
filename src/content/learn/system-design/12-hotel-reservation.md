---
title: Hotel Reservation
group: 6
---

*“Design a hotel booking system. People search for rooms, choose dates and book. Two people must not get the same last room.”*

## Understand the problem

*What is the unknown?* The last sentence. Everything else in this question is a website.

*What’s given?* Ask, and listen closely to the answer to the first one.

- Do people book a *particular room*, or a *type* of room? Almost always a type. “A double with breakfast”, and the hotel decides on 304 or 305 when you arrive. So we aren’t handing out rooms. We’re counting them.
- Do hotels deliberately sell more than they have? Many do, since some guests never turn up.
- Can people pay later? Cancel?
- Are we the only seller, or are the same rooms on other sites too?

> Someone books from the 3rd to the 6th. Which nights do they use? Why does this matter for people who arrive on the 6th?

The 3rd, 4th and 5th. They leave on the 6th, and that night is free again. The end date isn’t included. Get this wrong and every hotel in the system stands empty one night in between guests.

Numbers: 5,000 hotels with 200 rooms is a million rooms. If 70% are occupied and people stay three nights, that’s about 230,000 bookings a day, or *three per second*. Say this out loud. You don’t need a hundred database shards for three writes a second. Searching is maybe a thousand times that, and it’s a separate problem.

## Devise a plan

*Which data do you need?* For each hotel, room type and night: how many there are and how many are sold. One small row. For two years ahead and 20 room types per hotel, that’s 5,000 × 20 × 730, or 73 million rows. One ordinary database is fine with that.

A booking for three nights needs one room free on *each* of three rows. All or nothing. Nobody wants the 3rd and the 5th.

Now the race. One room left. Two people press “Book” together. Both programs read “1 left”, both decide it’s fine, both write. Two guests, one bed.

> The mistake is in the gap between looking and taking. Name two ways to close it.

**Lock it.** The first one to read the row holds on to it, and the second waits. Safe. If the first is slow, everyone queues.

**Take it conditionally.** Skip the looking. Say “add one to sold, *provided that* sold is still below the total”, as a single instruction. The database does it for one person, and tells the other that no rows were changed. No waiting, no gap.

The second is my choice here. It’s short, and the database guarantees it. A rule in the database is worth ten in your code, since every path has to go through it, including the script that somebody runs by hand on a Sunday.

## Carry it out

```flow
Guest -> Search service -> Search index + price cache
Guest -> Booking service -> Bookings and inventory (one SQL database)
Booking service -> Payment provider
Bookings and inventory (one SQL database) -(changes)-> Search index + price cache
```

The heart of it, and it really runs:

```python
def reserve(db, booking_id, hotel, room_type, nights):
    marks = ",".join("?" * len(nights))
    try:
        with db:
            db.execute("INSERT INTO bookings VALUES (?, ?, ?, 'held')",
                       (booking_id, hotel, room_type))
            changed = db.execute(
                f"""UPDATE inventory SET sold = sold + 1
                    WHERE hotel = ? AND room_type = ? AND night IN ({marks})
                      AND sold < total""",
                (hotel, room_type, *nights)).rowcount
            if changed != len(nights):
                raise LookupError("sold out")
        return "held"
    except LookupError:
        return "sold out"
    except db.IntegrityError:
        return "already held"
```

Three nights wanted, so three rows have to change. If only two did, one night is full, and raising an error undoes the lot: the two nights *and* the booking row. That’s what the transaction is for.

`booking_id` is created when the guest *opens* the booking page. Press the button twice, or lose the signal and try again, and it’s the same id. The second insert is refused, and we answer that the room is already theirs. *One intention, one id.*

**Why “held” and not “booked”?** Payment takes several seconds and happens somewhere else. Never keep a database transaction open while you wait for someone else’s computer. So hold the room for ten minutes, let them pay, then confirm. If they walk away, a clean-up job gives the nights back. For the awkward cases, such as money that arrives at minute eleven, decide in advance: try to get the room again, and refund if you can’t.

**Selling more than you have.** Then the condition is `sold < total + allowed_extra`. One word in the query, one number per hotel, and the hotel decides.

**Searching.** It needs geography, prices, photos and filters, and it’s read a thousand times more often. Use a search index that’s a few seconds behind. So it may show a room that has just gone. That’s fine, as long as the *booking* asks the real table. People accept “sorry, that was just taken”. They don’t accept two families at reception.

## Look back

*Check it with a test.* One room, a hundred people, all at once. One success and ninety-nine refusals, every time you run it. Offer this test in the interview.

- **The database goes down.** Bookings stop. Searching carries on. Keep a second copy that’s always up to date, and switch to it. Don’t take bookings blind and hope to sort it out.
- **A famous singer announces a concert.** Everyone wants the same hotel for the same night, so all the updates hit one row. They’re short, so a few hundred a second is all right. Beyond that, let people into the booking page in turns.
- **The clean-up job fails.** Held rooms never come back. Store `held_until` with the booking, so a hold that’s expired can be recognised by anyone and not only by the job.
- **The same rooms are sold on other sites.** Then the truth lives elsewhere, and you’ve got a copy. Ask the hotel’s system before confirming, or accept a fixed share of rooms that are yours alone. Bring it up, since that’s how the trade really works.

**At ten times the load?** Thirty writes a second. Still one database. When you do have to split, split by hotel, because no booking ever touches two.

**Moving from an old system?** You can’t have two systems selling the last room. So move hotel by hotel, each with a clear moment at which the new one is in charge. Copy the history first, freeze the hotel’s sales for a minute, copy the rest, switch.

**What does it cost?** The booking part is nearly free to run. Search is most of the bill. The expensive thing here is a mistake: a guest without a room costs you another hotel, a taxi and that guest.

*Look at where the effort went.* One UPDATE statement protects the last room. Everything around it, the search, the photos, the prices, is allowed to be a few seconds out of date, and that’s why the rest was easy.

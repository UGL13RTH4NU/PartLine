import { ComposerItem } from './splitter';

export const SAMPLE_SINGLE_TEXT = `Hey! Sorry for the massive wall of text—since this app cuts off messages at 2,000 characters, I used a splitter so you can read everything in order even if the texts arrive scrambled.

First, about next weekend's road trip: I mapped out the drive up the coast and found three stops worth making on Saturday morning. The bakery in Half Moon Bay opens at 7:30 AM, so if we leave by 6:45 AM we can grab coffee and pastries before traffic builds up on Highway 1. From there it is roughly 55 minutes to the trailhead, and parking near the north overlook fills up fast after 9:30 AM. Let me know if you want to bring your camera tripod because the coastal fog usually clears right around 10:15 AM and the ridge view is incredible.

Second, regarding the apartment lease renewal and utility split we talked about on Tuesday: I went back through the statements from July through November and totaled everything up. Electricity averaged $118 per month, internet stayed flat at $65, and water/trash came to $44 every two months. I put all of the receipts in our shared folder so you can double-check the numbers whenever you have a spare minute. If we renew for another twelve months before the 25th, management offered to waive the annual parking permit increase, which saves us $300 over the year.

Third, here is the gear checklist I am packing so we don't accidentally bring duplicates:
- Two-person tent, footprint tarp, and extra stakes
- Camp stove plus two small fuel canisters
- French press, kettle, and a bag of whole-bean coffee
- Headlamp, portable power bank (20,000 mAh), and USB-C cables
- First-aid kit, blister tape, and electrolyte packets

If you can cover the cooler, ice packs, dry snacks, and folding chairs, we should be completely set. Also, don't forget a warm fleece jacket—even when the afternoon hits 68 degrees, the wind off the water drops into the high 40s right after sunset.

Finally, about that book recommendation you asked for last week: the title is "The Design of Everyday Things" by Don Norman, and the audiobook narration is surprisingly good if you want something for your commute. Pair it with the podcast episode on urban transit I sent last month whenever you get a chance.

Text me back once you've got all parts—just check the Part numbers at the top if your phone delivers them out of order!`;

export const SAMPLE_ITEMS: ComposerItem[] = [
  {
    id: 'sample-1',
    title: 'Weekend Road Trip Timing',
    body: 'If we leave at 6:45 AM on Saturday, we can hit the Half Moon Bay bakery at 7:30 AM and still reach the north trailhead before 9:30 AM parking fills up. Coastal fog usually clears around 10:15 AM.',
    enabled: true,
  },
  {
    id: 'sample-2',
    title: 'Utility & Lease Renewal Breakdown',
    body: 'I totaled the July–November statements: electricity averaged $118/mo, internet was $65/mo, and water/trash ran $44 every two months. Management will waive the $300 annual parking increase if we sign the 12-month renewal before the 25th. All PDFs are in our shared drive.',
    enabled: true,
  },
  {
    id: 'sample-3',
    title: 'Shared Packing List (What I Have Covered)',
    body: 'I am bringing the two-person tent, extra stakes, camp stove with two fuel canisters, French press + kettle + beans, headlamp, 20,000 mAh battery pack, and first-aid kit. Could you bring the cooler, ice packs, snacks, and two folding chairs? Also pack a warm fleece for after sunset.',
    enabled: true,
  },
  {
    id: 'sample-4',
    title: 'Project Update & Monday Call',
    body: 'Our contractor confirmed the drywall repair is scheduled for Monday between 1:00 PM and 3:00 PM. I already cleared the hallway and moved the desk away from the window. No need for you to take off work—I can let them in from home and send photos once they wrap up.',
    enabled: true,
  },
  {
    id: 'sample-5',
    title: 'Book & Podcast Recommendation',
    body: 'The book I mentioned is "The Design of Everyday Things" by Don Norman. The audiobook is great for commuting. Let me know when all parts of this message come through so I know nothing got dropped!',
    enabled: true,
  },
];

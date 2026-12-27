import { eventsData } from "@/data/events";
import type { PageRoute } from "@/types/navigation";

// A target advances on a real click. Reading stops wait for the visitor.
export type Lesson = {
  text: string;
  target?: string;
  read?: string;
  optional?: boolean;
  viewer?: boolean;
  quiz?: { options: string[]; correct: number; hint: string };
};
const guide = (name:string) => '[data-guide="'+name+'"]';

export const lessons:Partial<Record<PageRoute,Lesson[]>> = {
  about:[
    {target:'[aria-label="Next highlight"]',text:"Tap the arrow to see another festival highlight."},
    {read:'[aria-label="Festival highlights"]',text:"Each slide introduces a different part of TRACES. Take a look before we explore the clubs."},
  ],
  clubs:[
    {target:'[aria-label="Next club"]',text:"Nine clubs, nine realms. Tap the right arrow to spin to another club."},
    {target:guide("open-realm"),text:"Tap the club name between the arrows to open its mission scroll."},
    {target:guide("realm-event"),optional:true,text:"The scroll lists this club’s competitions, team sizes and times. Tap the highlighted competition to inspect it."},
    {target:guide("close-event"),optional:true,text:"Read the mission details, then close the scroll. Next I’ll show you how to explore every club’s events together."},
    {target:'[aria-label="Close realm scroll"]',optional:true,text:"No competitions are listed here yet. Close the scroll to explore the full catalogue."},
  ],
  events:[
    {target:'.thor-events__tabs',text:"Explore all "+eventsData.length+" competitions by category. Pick a tab like Music & Dance to narrow the list."},
    {target:'.thor-archive__rail',text:"Choose any competition in this list to open its details. You can also search by title or filter by day."},
    {read:'.thor-stage',text:"Scroll through the mission for timing, venue, format and rules. Signing in lets you add eligible missions to your cart."},
    {target:'[aria-label="Close mission details"]',optional:true,text:"Close the detail sheet to return to the competition list."},
    {target:'.thor-events__tabs [role="tab"]',text:"Tap All to bring back every category. Review your choices before locking them in Cart."},
  ],
  schedule:[
    {target:guide("launch-vision"),text:"Try Heimdall’s Vision. It opens a 360° campus tour so you can get your bearings before the festival."},
    {viewer:true,target:guide("return-vision"),text:"Drag the view to look around campus. Use Go Back when you’re ready to plan your day."},
    {target:guide("schedule-day"),text:"Tap Day 2 to switch the timetable. Check times and venues for clashes."},
    {target:guide("schedule-event"),optional:true,text:"Tap Details on a schedule entry to see the competition without leaving the timetable."},
    {target:guide("close-event"),optional:true,text:"Read the event information, then close it to return to your day."},
  ],
  venues:[
    {target:guide("venues-day"),text:"Find where to go on the second day. Tap Day 2 to filter campus venues."},
    {target:guide("venue"),text:"Open this venue card to see which competitions take place there."},
    {target:guide("close-venue"),text:"Check the competitions and times at this venue. Close the card when you’re done."},
  ],
  register:[
    {read:'img[alt*="Scan to register"]',text:"This QR code opens registration on another device. On this device, use the registration link. Keep your participant ID for login."},
  ],
  cart:[
    {target:guide("team-cart"),optional:true,text:"Tap Team to separate group competitions from your solo entries."},
    {read:"main",text:"Solo and team entries lock separately. When should you lock your choices?",
      quiz:{options:["Right away","After checking for clashes"],correct:1,hint:"Locked choices can’t be changed. Check times and team members first."}},
  ],
  results:[
    {read:"main",text:"Published results give colleges 30, 20 and 10 points for first, second and third. How many points for second place?",
      quiz:{options:["10","20","30"],correct:1,hint:"Second place earns 20 points. Try again!"}},
  ],
  special:[
    {read:"main article",text:"Check the guest and pro-show cards for announcement status and appearance details."},
  ],
  sponsors:[
    {read:"main section:nth-of-type(2)",text:"Explore our partners by sponsorship tier. Scroll down to find out how to partner with TRACES."},
  ],
  contact:[
    {target:guide("question"),text:"Tap this question to expand its answer. This is where to look for festival and stay information."},
    {read:guide("answer"),text:"Read the answer, then scroll down for the helpline and email. You can also tap me and ask a festival question after the tour."},
  ],
};

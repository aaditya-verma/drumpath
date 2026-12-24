/* DrumPath — build version (v35 fix-queue item 2; v36). Shown at the bottom of Settings and in Search.
   `commit` is the code commit this build was made from (stamped in a follow-up commit, since a commit can't hold its own id). */
'use strict';
const APP={v:38,commit:'pending',date:'25 Dec 2026'};
const appVerLine=()=>`DrumPath v${APP.v} · commit ${APP.commit} · ${APP.date}`;

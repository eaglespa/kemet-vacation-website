import { domAnimation } from 'framer-motion';

// Animation features load as a separate chunk after first paint.
// domAnimation (not domMax) keeps every animation this site uses —
// enter/exit, whileInView, hover/tap, springs, AnimatePresence — while
// dropping the layout-projection/drag engine (~46KB) that only powered
// FLIP gliding on the trips grid filter; cards still animate in/out.
export default domAnimation;

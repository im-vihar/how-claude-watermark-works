import './style.css';

import { $ } from './lib/dom.js';
import { mountBuilder } from './levels/builder.js';
import { mountToggle } from './levels/toggle.js';
import { mountDetector } from './levels/detector.js';
import { mountBreaking } from './levels/breaking.js';

mountBuilder($('#toy-builder'));
mountToggle($('#toy-toggle'));
mountDetector($('#toy-detector'));
mountBreaking($('#toy-breaking'));

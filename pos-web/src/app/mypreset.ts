import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';

export const MyPreset = definePreset(Aura, {
    semantic: {
        primary: {
            50:  '#FFF8EC',
            100: '#FFEFD1',
            200: '#FFD99C',
            300: '#FFC163',
            400: '#FFAA38',
            500: '#dc7c1e',
            600: '#bd6819',
            700: '#9e5415',
            800: '#7f4211',
            900: '#66340e',
            950: '#3d1c06'
        }
    }
});

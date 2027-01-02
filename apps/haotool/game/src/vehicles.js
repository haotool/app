import { createEmira } from './emira49.js';
import { createEmiraCabin } from './emiraCabin.js';
import { drawEmira, drawEmiraDash } from './emiraFlat.js';
import { createM2 } from './m2.js';
import { createM2Cabin } from './m2Cabin.js';
import { drawM2, drawM2Dash } from './m2Flat.js';
import { Emira, M2, GR86 } from './sim.js';
import { createGR86 } from './gr86.js';
import { createGR86Cabin } from './gr86Cabin.js';
import { drawGR86, drawGR86Dash } from './gr86Flat.js';
import { createCar } from './car.js';
import { createCockpit } from './cockpit.js';
import { drawBody } from './flatcar.js';
import { drawDash } from './flatdash.js';
import { createNine } from './nine.js';
import { createNineCabin, drawNineDash } from './nineCabin.js';
import { drawNine } from './nineFlat.js';
import { createGTB } from './gtb.js';
import { createGTBCabin, drawGTBDash } from './gtbCabin.js';
import { drawGTB } from './gtbFlat.js';
import { createNismo } from './nismo.js';
import { createNismoCabin, drawNismoDash } from './nismoCabin.js';
import { drawNismo } from './nismoFlat.js';
import { createSupra } from './supra.js';
import { createSupraCabin, drawSupraDash } from './supraCabin.js';
import { drawSupra } from './supraFlat.js';
import { createHorse } from './horse.js';
import { createHorseCabin, drawHorseDash } from './horseCabin.js';
import { drawHorse } from './horseFlat.js';
import { createMX } from './mxBody.js';
import { createMXCabin, drawMXDash } from './mxCabin.js';
import { drawMX } from './mxFlat.js';
import { MX5, Car, Horse, TurboS, ZR1, GTB, Nismo, Supra } from './sim.js';
import { createZR1 } from './zr1.js';
import { createZR1Cabin, drawZR1Dash } from './zr1Cabin.js';
import { drawZR1 } from './zr1Flat.js';
export const vehicles = [
  {
    id: 'revuelto',
    make: 'Lamborghini',
    name: 'Revuelto',
    spec: ['V12', '1,015 CV', 'HPEV'],
    physics: Car,
    exterior: createCar,
    cockpit: createCockpit,
    drawBody,
    drawDash,
  },
  {
    id: '911',
    make: 'Porsche',
    name: '911 Turbo S',
    spec: ['H6', '711 PS', 'T-Hybrid'],
    physics: TurboS,
    exterior: createNine,
    cockpit: createNineCabin,
    drawBody: drawNine,
    drawDash: drawNineDash,
  },
  {
    id: 'zr1',
    make: 'Chevrolet',
    name: 'Corvette ZR1',
    spec: ['V8', '1,064 HP', 'RWD'],
    physics: ZR1,
    exterior: createZR1,
    cockpit: createZR1Cabin,
    drawBody: drawZR1,
    drawDash: drawZR1Dash,
  },
  {
    id: 'gtb',
    make: 'Ferrari',
    name: '296 GTB',
    spec: ['V6', '830 CV', 'PHEV'],
    physics: GTB,
    exterior: createGTB,
    cockpit: createGTBCabin,
    drawBody: drawGTB,
    drawDash: drawGTBDash,
  },
  {
    id: 'nismo',
    make: 'Nissan',
    name: 'Z NISMO',
    spec: ['V6', '420 HP', '9AT'],
    physics: Nismo,
    exterior: createNismo,
    cockpit: createNismoCabin,
    drawBody: drawNismo,
    drawDash: drawNismoDash,
  },
  {
    id: 'supra',
    make: 'Toyota',
    name: 'GR Supra',
    spec: ['I6', '382 HP', '6MT'],
    physics: Supra,
    exterior: createSupra,
    cockpit: createSupraCabin,
    drawBody: drawSupra,
    drawDash: drawSupraDash,
  },
  {
    id: 'horse',
    make: 'Ford',
    name: 'Dark Horse',
    spec: ['V8', '500 HP', '6MT'],
    physics: Horse,
    exterior: createHorse,
    cockpit: createHorseCabin,
    drawBody: drawHorse,
    drawDash: drawHorseDash,
  },
  {
    id: 'mx5',
    make: 'Mazda',
    name: 'MX-5 Club',
    spec: ['I4', '181 HP', '6MT'],
    physics: MX5,
    exterior: createMX,
    cockpit: createMXCabin,
    drawBody: drawMX,
    drawDash: drawMXDash,
  },
  {
    id: 'gr86',
    make: 'Toyota',
    name: 'GR86',
    spec: ['H4', '228 HP', '6MT'],
    physics: GR86,
    exterior: createGR86,
    cockpit: createGR86Cabin,
    drawBody: drawGR86,
    drawDash: drawGR86Dash,
  },
  {
    id: 'm2',
    make: 'BMW',
    name: 'M2 Coupé',
    spec: ['I6', '473 HP', '6MT'],
    physics: M2,
    exterior: createM2,
    cockpit: createM2Cabin,
    drawBody: drawM2,
    drawDash: drawM2Dash,
  },
  {
    id: 'emira',
    make: 'Lotus',
    name: 'Emira V6 SE',
    spec: ['V6', '400 BHP', '6MT'],
    physics: Emira,
    exterior: createEmira,
    cockpit: createEmiraCabin,
    drawBody: drawEmira,
    drawDash: drawEmiraDash,
  },
];
export const vehicleFor = (id) => vehicles.find((car) => car.id === id) || vehicles[0];

import { defineSymbol } from '../../kit/define';
import { drawStall, STALL_ANCHOR, STALL_BOX } from '../../parts/town-market';
import type { StallTrade } from '../../parts/town-market';
import { armsStall } from '../../parts/town-market-arms';
import { breadStall } from '../../parts/town-market-bread';
import { clothStall } from '../../parts/town-market-cloth';
import { fishStall } from '../../parts/town-market-fish';
import { flowerStall } from '../../parts/town-market-flowers';
import { spiceStall } from '../../parts/town-market-herbs';
import { jewelryStall } from '../../parts/town-market-jewels';
import { meatStall } from '../../parts/town-market-meat';
import { potionStall } from '../../parts/town-market-potions';
import { fruitStall, vegetableStall } from '../../parts/town-market-produce';
import { potteryStall } from '../../parts/town-market-wares';

const size: [number, number] = [STALL_BOX.w, STALL_BOX.h];

function stall(id: string, name: string, order: number, trade: StallTrade, tags: string[]) {
  return defineSymbol({
    id: `stall.${id}`,
    name,
    category: 'market',
    size,
    anchor: [...STALL_ANCHOR],
    order,
    tags: ['stall', 'market', 'booth', 'stand', 'vendor', 'shop', ...tags],
    placement: 'land',
    variants: 8,
    draw: (d) => drawStall(d, trade),
  });
}

export default [
  stall('fruit', 'Fruit Stall', 10, fruitStall, ['fruit', 'apples', 'orchard', 'grocer']),
  stall('vegetables', 'Vegetable Stall', 20, vegetableStall, ['vegetables', 'veg', 'greengrocer', 'cabbage', 'carrots', 'farm', 'produce']),
  stall('fish', 'Fish Stall', 30, fishStall, ['fish', 'fishmonger', 'seafood', 'crab', 'catch', 'harbor', 'ice']),
  stall('bread', 'Bread Stall', 40, breadStall, ['bread', 'bakery', 'baker', 'loaf', 'loaves', 'pretzel', 'pastry', 'pie']),
  stall('meat', 'Meat Stall', 50, meatStall, ['meat', 'butcher', 'sausage', 'ham', 'cleaver', 'chicken', 'charcuterie']),
  stall('cloth', 'Cloth Stall', 60, clothStall, ['cloth', 'fabric', 'textile', 'tailor', 'drapery', 'silk', 'weaver', 'linen']),
  stall('pottery', 'Pottery Stall', 70, potteryStall, ['pottery', 'potter', 'pots', 'jugs', 'clay', 'ceramic', 'amphora', 'vase', 'crockery']),
  stall('weapons', 'Weapon Stall', 80, armsStall, ['weapons', 'weapon', 'blacksmith', 'armory', 'armoury', 'sword', 'swords', 'shield', 'axe', 'spear', 'helmet', 'arms']),
  stall('spices', 'Spice Stall', 90, spiceStall, ['spices', 'spice', 'herbs', 'pepper', 'saffron', 'chili', 'powder', 'seasoning', 'bazaar', 'apothecary']),
  stall('flowers', 'Flower Stall', 100, flowerStall, ['flowers', 'flower', 'florist', 'bouquet', 'blossom', 'roses', 'tulips', 'garden', 'wreath', 'petals']),
  stall('potions', 'Potion Stall', 110, potionStall, ['potions', 'potion', 'alchemist', 'alchemy', 'apothecary', 'elixir', 'witch', 'magic', 'bottles', 'skull', 'cauldron']),
  stall('jewelry', 'Jewelry Stall', 120, jewelryStall, ['jewelry', 'jewellery', 'jeweler', 'gems', 'gold', 'necklace', 'ring', 'treasure', 'goldsmith', 'luxury']),
];

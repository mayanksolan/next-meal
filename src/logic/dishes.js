// The family's dishes. `every` is the rhythm in days.
// `like` groups similar dishes so they are not suggested on consecutive days.
const d = (id, name, role, every, more = {}) => ({
  id,
  name,
  role,
  every,
  veg: [],
  like: [],
  aka: [],
  ...more,
});

export const DISHES = [
  d('arhar', 'Arhar dal', 'dal', 7, { aka: ['toor dal', 'arhar'] }),
  d('kali-masoor', 'Kali masoor', 'dal', 7, {
    like: ['masoor'],
    aka: ['kali masoor dal', 'black masoor'],
  }),
  d('lauki-chana', 'Lauki chana dal', 'dal', 7, {
    veg: ['lauki'],
    aka: ['lauki chana', 'lauki dal', 'lauki'],
  }),
  d('green-moong', 'Green moong', 'dal', 7, {
    like: ['moong'],
    aka: ['green moong dal', 'hari moong', 'sabut moong'],
  }),
  d('moong-masoor', 'Moong masoor', 'dal', 7, {
    like: ['moong', 'masoor'],
    quick: true,
    aka: ['moong masoor dal'],
  }),
  d('sab-dal', 'Sab dal', 'dal', 7, {
    aka: ['mixed dal', 'mix dal', 'sabdal', 'sub dal', 'panchmel dal'],
  }),
  d('lobiya', 'Lobiya', 'dal', 14, { soak: true, aka: ['lobia', 'lobiya dal'] }),
  d('rajma', 'Rajma', 'dal', 35, { saturday: true, soak: true, aka: ['rajma chawal'] }),
  d('chole', 'Chole', 'dal', 35, {
    saturday: true,
    soak: true,
    aka: ['chhole', 'chola', 'kabuli chana'],
  }),
  d('kaale-chane', 'Kaale chane', 'dal', 35, {
    saturday: true,
    soak: true,
    aka: ['kala chana', 'black chana'],
  }),
  d('dal-makhani', 'Dal makhani', 'dal', 35, { saturday: true, soak: true, aka: ['makhani'] }),
  d('kadhi', 'Kadhi', 'dal', 35, {
    saturday: true,
    aka: ['kadi', 'karhi', 'kadhi chawal', 'kadhi pakoda'],
  }),
  d('shimla-mirch', 'Shimla mirch aloo', 'sabji', 7, {
    veg: ['shimla mirch'],
    like: ['aloo'],
    quick: true,
    aka: ['shimla mirch', 'capsicum aloo', 'aloo shimla mirch'],
  }),
  d('gobi-aloo', 'Gobi aloo', 'sabji', 7, {
    veg: ['gobi'],
    like: ['aloo'],
    aka: ['aloo gobi', 'gobi'],
  }),
  d('baingan-aloo', 'Baingan aloo', 'sabji', 7, {
    veg: ['baingan'],
    like: ['aloo', 'baingan'],
    aka: ['aloo baingan'],
  }),
  d('beans-aloo', 'Beans aloo', 'sabji', 7, {
    veg: ['beans'],
    like: ['aloo'],
    aka: ['aloo beans', 'beans'],
  }),
  d('baingan-bharta', 'Baingan bharta', 'sabji', 7, {
    veg: ['baingan'],
    like: ['baingan'],
    aka: ['bharta', 'baingan ka bharta'],
  }),
  d('kadhai-paneer', 'Kadhai paneer', 'sabji', 14, {
    turn: 'paneer',
    veg: ['paneer'],
    like: ['paneer'],
    aka: ['karahi paneer'],
  }),
  d('paneer-bhurji', 'Paneer bhurji', 'sabji', 14, {
    turn: 'paneer',
    veg: ['paneer'],
    like: ['paneer'],
    quick: true,
    aka: ['bhurji'],
  }),
  d('shahi-paneer', 'Shahi paneer', 'sabji', 7, {
    veg: ['paneer'],
    like: ['paneer'],
    special: true,
  }),
  d('saag', 'Saag with makke ki roti', 'full', 14, {
    winter: true,
    veg: ['sarson', 'palak'],
    aka: ['saag', 'sarson ka saag', 'saag makke ki roti', 'saag makki ki roti'],
  }),
  d('aloo-pyaaz-paratha', 'Aloo pyaaz paratha', 'breakfast', 14, {
    alsoLunch: true,
    like: ['paratha'],
    aka: ['aloo paratha', 'pyaaz paratha', 'aloo ka paratha'],
  }),
  d('gobi-paratha', 'Gobi paratha', 'breakfast', 14, {
    alsoLunch: true,
    veg: ['gobi'],
    like: ['paratha'],
    aka: ['gobi ka paratha'],
  }),
  d('aloo-gobi-paratha', 'Aloo gobi paratha', 'breakfast', 14, {
    alsoLunch: true,
    veg: ['gobi'],
    like: ['paratha'],
    aka: ['gobi aloo paratha', 'aloo gobi ka paratha'],
  }),
  d('gajar-halwa', 'Gajar ka halwa', 'sweet', 14, {
    winter: true,
    veg: ['gajar'],
    aka: ['gajar halwa', 'carrot halwa'],
  }),
  d('moong-chilla', 'Moong dal chilla', 'breakfast', 14, {
    aka: ['chilla', 'moong chilla', 'cheela'],
  }),
  d('avocado-toast', 'Avocado toast', 'breakfast', 14, { quick: true }),
  d('upma', 'Upma', 'breakfast', 14, { ahead: true, quick: true }),
  d('poha', 'Poha', 'breakfast', 14, { ahead: true, quick: true }),
  d('jawein-veg', 'Jawein veg', 'breakfast', 14, {
    ahead: true,
    like: ['jawein'],
    aka: ['jawein', 'veg jawein', 'vermicelli', 'seviyan'],
  }),
  d('jawein-aloo', 'Jawein aloo pyaaz', 'breakfast', 14, {
    ahead: true,
    like: ['jawein'],
    aka: ['jawein aloo'],
  }),
  d('sandwich', 'Aloo sandwich', 'breakfast', 14, { aka: ['sandwich'] }),
  d('bread-pakoda', 'Bread pakoda', 'breakfast', 14, { aka: ['bread pakora'] }),
  d('sooji-halwa', 'Sooji halwa', 'breakfast', 14, {
    weekend: true,
    aka: ['suji ka halwa', 'suji halwa'],
  }),
  d('poori-aloo', 'Poori aloo', 'breakfast', 14, { weekend: true, aka: ['aloo poori', 'poori'] }),
];

// The household routine, kept as settings so another family can have its own. 0 is Sunday.
export const SETTINGS = {
  cookDays: [1, 2, 3, 4, 5, 6],
  turnDay: 6,
  winterMonths: [11, 12, 1, 2],
  fastSpoiling: ['palak', 'sarson', 'beans', 'lauki'],
};

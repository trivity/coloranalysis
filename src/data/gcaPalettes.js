// Authoritative GCA 24-color palettes, transcribed from the Global Color
// Analysis workbook (GCA-Color-Analysis-Claude-Instructions.pdf). Slot order is
// clockwise from the top; see SLOT_FAMILIES. These are the real draping colors —
// used for swatches, draping boards, and the final color wheel.

export const GCA_PALETTES = {
  "Classic Spring": ["#20AB94","#77BB40","#BED83F","#E8E331","#EFC229","#EE9E2F","#F36621","#F2726F","#EF3617","#CA231A","#F23166","#F52B8E","#D5328D","#BC4F9E","#93298E","#F6F7EF","#EEDCAA","#BDB294","#BE8341","#4D1D0F","#335384","#3D75A8","#52A7C4","#6CC4C6"],
  "Classic Summer": ["#84C5BF","#2A7A77","#0AA48C","#E3DBAC","#E6DC7B","#A97869","#834A50","#6F233F","#91294A","#A45874","#CE8DA5","#6C2658","#815998","#5F3684","#434E8E","#F7F7F7","#8E93A6","#454753","#9D8D8D","#392F2E","#2B2259","#5489BB","#7FABC4","#2BA5A8"],
  "Classic Autumn": ["#0F3C28","#4B6526","#444317","#9B872E","#CEB737","#9C5D16","#7B3917","#A34418","#91201A","#7C2313","#63160C","#9B363A","#762546","#6A1647","#521131","#F2F3E3","#AB925C","#4F4931","#5D310E","#3A1F0E","#26234E","#1F354A","#134141","#195C55"],
  "Classic Winter": ["#124B56","#164439","#0B5F45","#E3DF88","#ECDA2E","#E4693F","#621711","#A82A38","#E4374B","#EBB0C6","#ED328B","#7D1A49","#651B8C","#3F3F97","#B3B3CF","#FFFFFF","#55555F","#000000","#786D67","#3A302E","#1A0F39","#41499E","#9BC5DB","#48B7CB"],
  "Classic Cool": ["#4EBAC7","#13725E","#47B48A","#E9F2AF","#E6EB84","#E68572","#5D1928","#A53148","#E24162","#F099B9","#DA5199","#4B2878","#67329A","#9C96C2","#5665A8","#FBFBFB","#ABAEBD","#373743","#C1AB9E","#3C312D","#2B2457","#4C53A1","#98B6D0","#2F7B9B"],
  "Cool Summer": ["#60BDC4","#2A696E","#248A74","#EBEBAB","#E9E17E","#E39275","#C87062","#5E1E2E","#983450","#BE506D","#C07397","#AD4580","#7B4791","#5F3090","#47479D","#FBFBFB","#848391","#5D5C6C","#B09F95","#554138","#251E4A","#314276","#4C7BAF","#3694AE"],
  "Cool Winter": ["#11515D","#1B5956","#0B965B","#EAEE9F","#E7E368","#E97C5F","#641920","#A22B41","#EA6384","#F2A6C3","#EC318C","#8F235D","#4F1782","#B389B7","#473694","#FBFBFB","#9592A3","#232428","#9C8C7D","#302923","#23144D","#404A9F","#82B2C9","#34ADC2"],
  "Classic Warm": ["#218E7B","#139241","#90C735","#F2D732","#D7A22E","#EC7823","#DB6525","#DD431D","#BB2C1C","#801711","#671B0E","#F05C68","#E93943","#C93490","#8F228B","#F3F5E7","#E9D187","#A8A584","#70461C","#4B3013","#253859","#327794","#51BBC9","#54B7A3"],
  "Warm Spring": ["#44B482","#28A94C","#98C536","#ECDF30","#ECB830","#EE992E","#EF7522","#DE4E45","#C0231A","#A32A0B","#8D1F12","#EF355E","#ED378E","#BB2B8C","#8C3593","#F5F7EA","#EEDC9E","#B3AA89","#885619","#4A2A15","#29466E","#2D86AE","#64BBCE","#1D9F9F"],
  "Warm Autumn": ["#056A58","#8BB247","#7D932F","#D7C547","#CCB032","#CA9825","#CB6221","#BF492D","#BE241A","#902012","#751B10","#C3334E","#93233B","#811F68","#511670","#F4F5ED","#BF994E","#A1A082","#8D5E18","#422913","#28375E","#30667E","#2D8CA0","#1B9A89"],
  "Classic Vivid": ["#5CBDCE","#21A246","#77C562","#EEF23D","#ECF463","#F28B62","#F4491B","#F03516","#CF2518","#811A1B","#F33283","#F43362","#BA244A","#9A208D","#6F2D97","#F9FAF5","#E2D1B7","#858681","#3F2411","#2B1E0B","#191D3A","#373B82","#3A86B7","#2EA9B8"],
  "Vivid Spring": ["#46B779","#26A743","#B4DC3B","#EEEF39","#EDF355","#F29343","#F16528","#F4504E","#F1381A","#972211","#D32C3D","#F2326E","#DA3289","#DF5AA9","#9E2290","#F7F8F0","#F1E5BB","#A69776","#A77C38","#4C2A11","#253C65","#43559F","#30ADBF","#21AA90"],
  "Vivid Winter": ["#0B685D","#04A67F","#12A149","#E9EA36","#E6EC72","#F08559","#F15421","#7B191A","#BF2317","#EE3725","#92234D","#DF3282","#842488","#8D63AB","#552B91","#F7F8F3","#616161","#1C1713","#B5A294","#1C1713","#161131","#392876","#3B76AE","#4CB5C8"],
  "Classic Soft": ["#63B3A6","#327B46","#52A66B","#B5B158","#B8B67B","#D19684","#A6503F","#BE6362","#9E4040","#752B2A","#51212D","#772B49","#B75D80","#B1509D","#8C468F","#F7F8F2","#9C9384","#B4B8B9","#524C40","#34352F","#28405C","#426494","#628AAE","#3F8D8D"],
  "Soft Summer": ["#56A1B8","#1E6C54","#63A484","#DED383","#E1D99B","#B07B6B","#99655A","#C57882","#A3515F","#7E2F42","#5F2D38","#B675AD","#783B80","#574084","#695A9D","#F4F3EF","#C9CDD0","#818284","#A89E92","#534F46","#2B3559","#415B94","#5C7DB0","#74AAC2"],
  "Soft Autumn": ["#36918C","#326230","#71A05C","#B8A853","#9F8B34","#85472E","#A57253","#B25550","#953D33","#773E45","#60242C","#954D72","#D287A8","#88659B","#624A86","#F3F3E9","#D9CBA8","#817F72","#695435","#433220","#25334E","#335674","#5187A1","#275F5E"],
  "Classic Light": ["#73CAB7","#6BBE7A","#B3D9B2","#EAF372","#E9F3AE","#F0C6B0","#F2947B","#F47E7A","#D05452","#CA6F81","#A34A5C","#F06A9F","#E9AECA","#BFA9CD","#AD8EBA","#FCFCFA","#E4DCCF","#D2D3CB","#6C5B49","#404036","#426288","#479BC0","#72C0D4","#A0D2D1"],
  "Light Spring": ["#45B28B","#91D393","#CCE45C","#E9F3AE","#F2DA6C","#EEB073","#F18054","#F09695","#F26060","#DD4B4B","#CB535D","#EC4499","#F85FA2","#DA6FB3","#B35CA1","#F5F6EE","#EDE0BD","#C3BDA7","#BA915D","#533E2B","#2C4F6D","#3E6C9D","#39B2C3","#70C5CA"],
  "Light Summer": ["#46ADA9","#5FB48A","#8BCCA2","#E4E982","#EBEBAB","#D99F91","#DA716B","#ECA7AA","#CD5C62","#92474E","#BE6A9B","#C282B6","#8E549E","#987CB6","#847EBA","#F6F6F4","#D3D9D7","#959492","#C2B9AA","#5B5243","#2C4065","#478BBC","#6AB1C5","#81C7D3"],
  "Classic Dark": ["#1E6261","#093C1B","#04743A","#746E22","#AFA93B","#A1503D","#7B2D21","#A42E24","#791811","#561010","#390E17","#811B40","#65182C","#743470","#380A39","#F5F4F0","#908474","#464644","#413421","#21221C","#131B2E","#242247","#34577F","#14474A"],
  "Dark Autumn": ["#06624D","#375D24","#3B411B","#756C21","#BBB22F","#B5532C","#A44F16","#B13223","#831B12","#5B1520","#440814","#801D31","#8E2C43","#792064","#400930","#F4F2E6","#8A7860","#4F4B3F","#402311","#2A1E0E","#131E34","#263650","#195064","#194C47"],
  "Dark Winter": ["#1B99A8","#103B28","#116237","#E9DE37","#D3BF3C","#C7603D","#9B3D1B","#4B0A0E","#5F1514","#891C22","#BD232D","#AA276B","#751851","#752190","#421766","#FDFDFD","#606163","#17181A","#776D61","#231917","#100A24","#3C2A80","#46439A","#307795"],
};

// Slot roles (0-23), clockwise from the top.
export const SLOT_FAMILIES = {
  teals: [0, 1, 2],
  yellows: [3, 4],
  warmReds: [5, 6, 7, 8, 9, 10], // oranges / corals / reds / pinks
  berries: [11, 12, 13, 14], // berries / purples
  white: 15,
  neutrals: [16, 17, 18, 19], // neutrals and browns
  navy: 20,
  blues: [21, 22, 23], // blues / aquas
};

// Representative swatch per palette for chips/avatars (a signature red).
export const GCA_REPRESENTATIVE = Object.fromEntries(
  Object.entries(GCA_PALETTES).map(([name, c]) => [name, c[8]])
);

// Draping-board rows mirror the workbook's two pages.
// Board 1: a green, a red, a purple, a blue. Board 2: a yellow, an orange/coral,
// the white, a dark neutral.
export const BOARD_SLOTS = {
  board1: [2, 8, 13, 21],
  board2: [3, 6, 15, 18],
};

export function gcaColors(name) {
  return GCA_PALETTES[name] || [];
}

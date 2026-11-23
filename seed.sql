-- AyurScan Seed Data
-- Curated Indian ICMR-NIN Aligned Nutrition + Ayurvedic Dravyaguna Properties

-- Incompatible Rules (Viruddha Ahara)
INSERT OR IGNORE INTO incompatible_rules (rule_code, tag_a, tag_b, severity, title, explanation, remedy) VALUES
('VIRUDDHA_MILK_CITRUS', 'milk', 'sour_fruit', 'warning', 'Milk with Sour / Citrus Fruits', 'Combining sour acidic fruits with milk causes milk proteins to curdle in the stomach, leading to Ama (toxic digestive byproduct) and skin irritations.', 'Drink milk separately at least 2 hours before or after consuming citrus fruits.'),
('VIRUDDHA_MILK_FISH', 'milk', 'fish', 'warning', 'Milk with Fish (Matsya + Dugdha)', 'Charaka Samhita warns that fish (Ushna / heating) and milk (Sheeta / cooling) possess opposite Virya, obstructing micro-channels (Srotas) and aggravating Pitta/blood.', 'Consume fish with cooling coriander or fennel broth; never combine with milk, cream, or dairy gravies.'),
('VIRUDDHA_MILK_SALTY', 'milk', 'salty_savory', 'caution', 'Milk with Salty / Savory Foods', 'Salt and dairy milk possess opposing energetic properties (Lavana vs Madhura). Regular combination disrupts electrolyte and digestive enzyme balance.', 'Enjoy milk as a standalone nourishing drink; pair savory meals with spiced buttermilk or warm water instead.'),
('VIRUDDHA_BANANA_DAIRY', 'banana', 'dairy_milk_curd', 'warning', 'Banana with Milk or Curd', 'Banana becomes sour during post-digestive transformation (Vipaka), neutralizing gastric fire and creating heavy, mucus-forming toxin (Ama).', 'If having a fruit shake, add a pinch of cardamom and cinnamon powder to stimulate Agni, or consume fruits independently.'),
('VIRUDDHA_CURD_NIGHT', 'curd', 'night_meal', 'warning', 'Curd (Dahi) at Dinner / Night', 'Curd is Abhishyandi (blocks circulatory channels) and heavy to digest. Consumed at night when Kapha naturally peaks, it fosters sinus congestion, bloating, and sluggish metabolism.', 'Swap nighttime curd with light cumin buttermilk (Chaas) or warm turmeric milk (Haldi Doodh).'),
('VIRUDDHA_CURD_FRIED', 'curd', 'deep_fried', 'caution', 'Curd with Heavy Deep-Fried Food', 'Combining heavy lipid-rich deep-fried foods with curd overburdens the gallbladder and pancreatic Agni, leading to acid reflux and lethargy.', 'Add roasted jeera (cumin) powder, rock salt (Sendha Namak), and fresh mint to ease fat digestion.'),
('VIRUDDHA_COLD_FRIED', 'cold_drink', 'deep_fried', 'warning', 'Chilled Beverage with Hot Fried Food', 'Icy or cold liquids immediately freeze ingested cooking oils and douse the metabolic fire (Manda Agni), delaying gastric emptying.', 'Sip warm water, ginger water, or warm fennel tea alongside fried snacks rather than chilled sodas.'),
('VIRUDDHA_HONEY_HOT', 'honey', 'hot_meal', 'warning', 'Heated Honey or Honey with Boiling Liquids', 'Charaka Samhita states that heated honey (or honey mixed into boiling liquids) becomes toxic (Ama-karaka) as its chemical lattice denatures.', 'Always let tea, kadha, or water cool to lukewarm before stirring in raw honey.');

-- 55+ Curated Indian Foods
INSERT OR IGNORE INTO foods (
    name, hindi_name, slug, aliases_json, category, default_unit, serving_grams,
    calories_kcal, protein_g, carbs_g, fat_g, fiber_g,
    virya, virya_intensity, rasa_json, guna_json,
    vata_effect, pitta_effect, kapha_effect,
    anupana_tip, best_time, avoid_at_night, food_tags_json
) VALUES
-- 1. Roti & Breads
('Whole Wheat Phulka Roti', 'फुल्का रोटी', 'phulka-roti', '["chapati","roti","phulka","wheat roti"]', 'roti_bread', '1 roti', 35,
 85.0, 3.0, 17.5, 0.5, 2.3,
 'neutral', 1, '["sweet"]', '["light","dry"]',
 0, 0, 0,
 'Apply a few drops of A2 cow ghee to balance Vata and dryness.', 'anytime', 0, '["wheat","grain","salty_savory"]'),

('Ghee Paratha', 'घी पराठा', 'ghee-paratha', '["paratha","plain paratha","sada paratha"]', 'roti_bread', '1 paratha', 60,
 180.0, 4.0, 22.0, 8.5, 2.5,
 'ushna', 1, '["sweet"]', '["heavy","oily","nourishing"]',
 -1, 0, 1,
 'Pair with digestive mint coriander chutney or roasted jeera curd at lunch.', 'afternoon', 0, '["wheat","ghee","heavy","salty_savory"]'),

('Aloo Paratha', 'आलू पराठा', 'aloo-paratha', '["alu paratha","potato paratha"]', 'roti_bread', '1 paratha', 110,
 240.0, 5.0, 34.0, 9.5, 3.8,
 'ushna', 1, '["sweet","salty"]', '["heavy","oily"]',
 -1, 1, 1,
 'Incorporate ajwain (carom seeds) and anardana in the stuffing to prevent gas.', 'morning', 0, '["wheat","potato","heavy","salty_savory"]'),

('Bajra Roti', 'बाजरा रोटी', 'bajra-roti', '["pearl millet roti","bajre ki roti"]', 'roti_bread', '1 roti', 50,
 135.0, 3.8, 25.0, 2.1, 4.2,
 'ushna', 2, '["sweet","astringent"]', '["dry","heating","heavy"]',
 0, 1, -1,
 'Consume with a dollop of white butter (makhan) or jaggery to pacify excessive dryness.', 'anytime', 0, '["millet","gluten_free","salty_savory"]'),

('Jowar Roti', 'ज्वार रोटी', 'jowar-roti', '["sorghum roti","jowar bhakri"]', 'roti_bread', '1 roti', 45,
 115.0, 3.2, 23.5, 1.0, 3.5,
 'sheeta', 1, '["sweet","astringent"]', '["light","dry"]',
 1, -1, -1,
 'Pair with warm lentil soup or spiced garlic chutney to warm up digestion.', 'anytime', 0, '["millet","gluten_free","cooling"]'),

('Makki ki Roti', 'मक्के की रोटी', 'makki-ki-roti', '["corn roti","makki roti"]', 'roti_bread', '1 roti', 55,
 145.0, 3.5, 26.5, 2.8, 3.9,
 'ushna', 2, '["sweet"]', '["heavy","dry"]',
 1, 0, -1,
 'Best enjoyed with Sarson ka Saag and a teaspoon of fresh desi ghee.', 'afternoon', 0, '["corn","winter_food","heavy"]'),

('Tandoori Naan', 'तंदूरी नान', 'tandoori-naan', '["butter naan","plain naan","naan"]', 'roti_bread', '1 naan', 90,
 260.0, 7.5, 45.0, 6.0, 1.8,
 'neutral', 1, '["sweet"]', '["heavy","mucus_forming"]',
 0, 0, 2,
 'Chew roasted fennel seeds (saunf) with mishri post-meal to alleviate stomach heaviness.', 'afternoon', 0, '["maida","refined_flour","heavy","salty_savory"]'),

('Bhatura', 'भटूरा', 'bhatura', '["bhature","fried bhatura"]', 'roti_bread', '1 bhatura', 85,
 290.0, 6.0, 36.0, 14.0, 1.2,
 'ushna', 2, '["sweet","salty"]', '["heavy","oily"]',
 -1, 1, 2,
 'Take warm ginger-lemon water post-meal to burn accumulated fried Ama.', 'afternoon', 0, '["fried","deep_fried","heavy","salty_savory"]'),

('Poori', 'पूरी', 'poori', '["puri","fried puri"]', 'roti_bread', '1 poori', 30,
 110.0, 2.0, 14.0, 5.5, 0.9,
 'ushna', 1, '["sweet","salty"]', '["heavy","oily"]',
 -1, 1, 1,
 'Infuse ajwain into dough; avoid drinking ice-cold water immediately after.', 'morning', 0, '["fried","deep_fried","salty_savory"]'),

-- 2. Dal & Legumes
('Yellow Moong Dal', 'पीली मूंग दाल', 'yellow-moong-dal', '["moong dal","peeli dal","split mung"]', 'dal_legume', '1 katori', 150,
 120.0, 7.5, 18.0, 2.2, 3.6,
 'sheeta', 1, '["sweet","astringent"]', '["light","soothing"]',
 0, -1, -1,
 'Tempered with cumin, ghee, and hing; suitable for all three doshas (Tridoshic).', 'anytime', 0, '["dal","lentil","tridoshic","salty_savory"]'),

('Dal Tadka (Toor)', 'दाल तड़का (अरहर)', 'dal-tadka-toor', '["toor dal","arhar dal","yellow dal tadka"]', 'dal_legume', '1 katori', 150,
 145.0, 8.0, 21.0, 3.5, 4.0,
 'sheeta', 1, '["sweet","astringent"]', '["light","dry"]',
 1, -1, 0,
 'Ensure generous tadka with hing (asafetida) and ghee to prevent Vata gas formation.', 'anytime', 0, '["dal","lentil","salty_savory"]'),

('Dal Makhani', 'दाल मखनी', 'dal-makhani', '["maa ki dal","urad dal makhani"]', 'dal_legume', '1 katori', 160,
 260.0, 9.5, 24.0, 14.5, 5.2,
 'ushna', 1, '["sweet","salty"]', '["heavy","oily","unctuous"]',
 -1, 1, 2,
 'Add crushed green cardamom and ginger juliennes to counter rich butter heaviness.', 'afternoon', 0, '["heavy","cream","dairy","salty_savory"]'),

('Rajma Masala', 'राजमा मसाला', 'rajma-masala', '["kidney beans curry","rajma"]', 'dal_legume', '1 katori', 170,
 210.0, 10.5, 30.0, 5.5, 6.8,
 'neutral', 1, '["sweet","astringent"]', '["heavy","dry"]',
 1, 0, 0,
 'Always cook with generous fresh ginger, bay leaf, and cloves to ease digestion.', 'afternoon', 0, '["legume","protein","salty_savory"]'),

('Chole Masala', 'छोले मसाला', 'chole-masala', '["chana masala","punjabi chole","kabuli chana"]', 'dal_legume', '1 katori', 170,
 235.0, 11.0, 33.0, 6.5, 7.5,
 'ushna', 1, '["astringent","pungent"]', '["heavy","dry"]',
 1, 1, 0,
 'Simmer with anardana (pomegranate seed) and ajwain to alleviate bloating.', 'afternoon', 0, '["legume","protein","salty_savory"]'),

('Sambar', 'सांभर', 'sambar', '["south indian sambar","sambhar"]', 'dal_legume', '1 katori', 160,
 110.0, 5.5, 16.5, 2.5, 3.8,
 'ushna', 1, '["sour","pungent","astringent"]', '["light"]',
 -1, 1, -1,
 'Rich in digestive drumstick and curry leaves; balance high tamarind sourness if Pitta is high.', 'anytime', 0, '["dal","vegetable","sour","salty_savory"]'),

('Kadhi Pakora', 'कढ़ी पकोड़ा', 'kadhi-pakora', '["besan kadhi","punjabi kadhi"]', 'dal_legume', '1 bowl', 180,
 220.0, 6.5, 20.0, 13.0, 2.2,
 'ushna', 1, '["sour","salty","pungent"]', '["heavy","fermented"]',
 -1, 1, 1,
 'Tadka with fenugreek seeds (methi dana) balances curd sourness and gas.', 'afternoon', 1, '["curd","fermented","dairy","fried","salty_savory"]'),

('Sprouted Moong Chaat', 'अंकुरित मूंग चाट', 'sprouted-moong-chaat', '["sprouts salad","moong sprouts chaat"]', 'dal_legume', '1 katori', 120,
 105.0, 8.2, 16.0, 0.8, 4.5,
 'sheeta', 1, '["astringent","sweet"]', '["light","dry"]',
 1, -1, -1,
 'Steam sprouts lightly and toss with roasted cumin and lemon juice to prevent raw Vata vayu.', 'morning', 0, '["sprouts","protein","light"]'),

-- 3. Sabzi & Curries
('Palak Paneer', 'पालक पनीर', 'palak-paneer', '["spinach paneer","saag paneer"]', 'sabzi', '1 katori', 150,
 215.0, 11.5, 8.0, 15.5, 3.2,
 'sheeta', 1, '["astringent","sweet"]', '["heavy","nourishing"]',
 -1, 0, 1,
 'Use freshly made cottage cheese and sauté garlic to warm up the cold spinach.', 'anytime', 0, '["paneer","spinach","dairy","salty_savory"]'),

('Paneer Butter Masala', 'पनीर बटर मसाला', 'paneer-butter-masala', '["paneer makhani","shahi paneer"]', 'sabzi', '1 bowl', 180,
 340.0, 13.0, 14.0, 26.0, 2.8,
 'ushna', 2, '["sweet","sour","salty"]', '["heavy","oily"]',
 -1, 2, 2,
 'Drink lukewarm water post-meal; garnish with fresh green coriander.', 'afternoon', 0, '["paneer","dairy","heavy","cream","salty_savory"]'),

('Bhindi Masala', 'भिंडी मसाला', 'bhindi-masala', '["okra fry","bhindi fry","lady finger curry"]', 'sabzi', '1 katori', 120,
 110.0, 2.5, 11.0, 6.5, 3.5,
 'sheeta', 1, '["sweet","astringent"]', '["slimy","light"]',
 -1, -1, 0,
 'Sauté with ajwain and amchur to clear mucilaginous texture and stimulate Agni.', 'anytime', 0, '["vegetable","green","salty_savory"]'),

('Aloo Gobi', 'आलू गोभी', 'aloo-gobi', '["potato cauliflower curry","alu gobi"]', 'sabzi', '1 katori', 140,
 135.0, 3.2, 17.0, 6.2, 3.6,
 'ushna', 1, '["pungent","sweet"]', '["dry","light"]',
 1, 0, 0,
 'Generous fresh ginger juliennes and hing are essential to counter cauliflower gas.', 'afternoon', 0, '["vegetable","salty_savory"]'),

('Lauki Sabzi (Bottle Gourd)', 'लौकी की सब्जी', 'lauki-sabzi', '["ghiya sabzi","doodhi sabzi","bottle gourd curry"]', 'sabzi', '1 katori', 140,
 70.0, 1.8, 8.5, 3.2, 2.8,
 'sheeta', 2, '["sweet"]', '["light","cooling","watery"]',
 0, -2, -1,
 'Tempered with cumin and turmeric; supreme Pitta-soothing and detoxifying curry.', 'anytime', 0, '["vegetable","cooling","light","salty_savory"]'),

('Baingan Bharta', 'बैंगन का भर्ता', 'baingan-bharta', '["roasted eggplant mash","brinjal bharta"]', 'sabzi', '1 katori', 140,
 125.0, 2.6, 12.0, 7.5, 4.1,
 'ushna', 2, '["pungent","bitter"]', '["sharp","light"]',
 -1, 1, -1,
 'Charring over flame creates heating Virya; balance with fresh coriander and ghee.', 'afternoon', 0, '["vegetable","nightshade","salty_savory"]'),

('Mix Veg Dry Curry', 'मिक्स वेज सब्जी', 'mix-veg-dry', '["mixed vegetable","mix veg"]', 'sabzi', '1 katori', 130,
 115.0, 3.0, 14.5, 5.0, 3.4,
 'neutral', 1, '["sweet","pungent"]', '["light"]',
 0, 0, 0,
 'Balanced combination of carrots, beans, and peas; add black pepper for assimilation.', 'anytime', 0, '["vegetable","salty_savory"]'),

('Chana Saag', 'चना साग', 'chana-saag', '["chickpea greens","saag"]', 'sabzi', '1 katori', 140,
 95.0, 4.5, 11.0, 3.8, 4.2,
 'sheeta', 1, '["astringent","bitter"]', '["light","dry"]',
 1, -1, -1,
 'Cook with mustard oil and garlic to counterbalance raw cold astringency.', 'afternoon', 0, '["greens","vegetable","salty_savory"]'),

('Egg Bhurji', 'अंडा भुर्जी', 'egg-bhurji', '["scrambled eggs indian","anda bhurji"]', 'protein', '1 plate (2 eggs)', 120,
 190.0, 13.5, 3.5, 13.5, 0.8,
 'ushna', 2, '["sweet","salty","pungent"]', '["heavy","heating"]',
 -1, 1, 1,
 'Add fresh mint and tomatoes to balance internal egg heat.', 'morning', 0, '["egg","protein","salty_savory"]'),

('Home-Style Chicken Curry', 'घर का चिकन करी', 'chicken-curry-home', '["tari wala chicken","chicken curry","murgh curry"]', 'protein', '1 bowl', 180,
 270.0, 24.0, 6.0, 16.5, 1.2,
 'ushna', 2, '["sweet","pungent"]', '["heavy","nourishing"]',
 -2, 1, 1,
 'Spiced with coriander seed powder and fennel to soothe digestive Pitta fire.', 'afternoon', 0, '["chicken","meat","protein","salty_savory"]'),

('Fish Curry (Home-Style)', 'मछली करी', 'fish-curry-home', '["machli curry","rohu curry","coastal fish curry"]', 'protein', '1 bowl', 170,
 220.0, 21.0, 5.0, 12.5, 0.8,
 'ushna', 2, '["sweet","pungent","sour"]', '["light","heating"]',
 -1, 2, 0,
 'Never combine with milk or dairy; garnish with fresh lime and curry leaves.', 'afternoon', 0, '["fish","seafood","protein","salty_savory"]'),

-- 4. Rice & Meals
('Steamed White Rice', 'उबले सफेद चावल', 'steamed-white-rice', '["plain rice","steamed rice","chawal","bhat"]', 'rice_biryani', '1 katori', 130,
 165.0, 3.2, 36.0, 0.4, 0.6,
 'sheeta', 1, '["sweet"]', '["light","easy_to_digest"]',
 -1, -1, 1,
 'Sip warm water or pair with yellow dal to provide wholesome complete amino balance.', 'anytime', 0, '["rice","grain","cooling"]'),

('Jeera Rice', 'जीरा राइस', 'jeera-rice', '["cumin rice","zeera rice"]', 'rice_biryani', '1 katori', 140,
 195.0, 3.5, 37.0, 3.8, 0.9,
 'sheeta', 1, '["sweet","pungent"]', '["light"]',
 -1, -1, 0,
 'Cumin seeds stimulate pachaka pitta, eliminating cold rice mucus tendencies.', 'anytime', 0, '["rice","cumin","light"]'),

('Moong Dal Khichdi', 'मूंग दाल खिचड़ी', 'moong-dal-khichdi', '["khichri","khichdi","ayurvedic khichdi"]', 'rice_biryani', '1 bowl', 220,
 215.0, 8.5, 38.0, 3.5, 4.0,
 'neutral', 1, '["sweet","astringent"]', '["light","cleansing","soothing"]',
 -1, -1, -1,
 'Add a spoon of A2 cow ghee and crushed black pepper; supreme Ayurvedic healing food.', 'anytime', 0, '["khichdi","tridoshic","healing","rice","dal"]'),

('Curd Rice (Thayir Sadam)', 'दही भात (कर्ड राइस)', 'curd-rice', '["thayir sadam","dahi chawal"]', 'rice_biryani', '1 bowl', 200,
 230.0, 6.8, 38.0, 5.5, 1.2,
 'sheeta', 2, '["sweet","sour"]', '["heavy","cooling"]',
 -1, -2, 2,
 'Tadka with curry leaves, mustard seeds, and ginger; avoid taking during late dinner.', 'afternoon', 1, '["curd","dairy","rice","cooling"]'),

('Vegetable Pulao', 'वेज पुलाव', 'veg-pulao', '["veggie pulao","vegetable rice"]', 'rice_biryani', '1 bowl', 180,
 240.0, 5.2, 42.0, 5.8, 3.0,
 'neutral', 1, '["sweet"]', '["nourishing","light"]',
 -1, 0, 1,
 'Serve with fresh mint raita or spiced chaas at lunch.', 'afternoon', 0, '["rice","vegetable","salty_savory"]'),

('Chicken Biryani', 'चिकन बिरयानी', 'chicken-biryani', '["biryani","murgh biryani"]', 'rice_biryani', '1 plate', 280,
 480.0, 26.0, 54.0, 18.0, 2.5,
 'ushna', 2, '["pungent","sweet","salty"]', '["heavy","heating"]',
 -1, 2, 1,
 'Pair with cucumber onion raita and drink lukewarm water to digest heavy spices.', 'afternoon', 0, '["rice","chicken","heavy","spicy","salty_savory"]'),

-- 5. Breakfast
('Poha', 'पोहा', 'poha', '["kanda poha","batata poha","flattened rice"]', 'breakfast', '1 plate', 150,
 210.0, 4.2, 38.0, 4.8, 2.8,
 'sheeta', 1, '["sweet"]', '["light"]',
 0, -1, 0,
 'Squeeze fresh lemon and garnish with crushed roasted peanuts and curry leaves.', 'morning', 0, '["breakfast","rice","light"]'),

('Suji Upma', 'सूजी उपमा', 'suji-upma', '["rava upma","semolina upma"]', 'breakfast', '1 plate', 150,
 225.0, 5.0, 39.0, 5.5, 2.2,
 'neutral', 1, '["sweet","salty"]', '["warm","light"]',
 0, 0, 1,
 'Cook with mustard seeds, grated ginger, and curry leaves to boost digestibility.', 'morning', 0, '["breakfast","semolina","salty_savory"]'),

('Steamed Idli (2 pcs)', 'इडली (2 पीस)', 'steamed-idli', '["idly","plain idli","rice cake"]', 'breakfast', '2 pcs', 100,
 130.0, 4.2, 28.0, 0.4, 1.8,
 'sheeta', 1, '["sweet","sour"]', '["light","fermented"]',
 0, 0, 0,
 'Steamed and naturally fermented; pair with light coconut or tomato dal chutney.', 'morning', 0, '["fermented","steamed","breakfast","light"]'),

('Masala Dosa', 'मसाला डोसा', 'masala-dosa', '["crispy dosa","dosa"]', 'breakfast', '1 dosa', 160,
 310.0, 6.5, 46.0, 11.5, 3.2,
 'ushna', 1, '["sour","sweet","salty"]', '["fermented","crispy","heavy"]',
 -1, 1, 1,
 'Enjoy with fresh coriander mint chutney and hot vegetable sambar.', 'morning', 0, '["fermented","potato","breakfast","salty_savory"]'),

('Moong Dal Chilla', 'मूंग दाल चीला', 'moong-dal-chilla', '["puda","cheela","moong chilla"]', 'breakfast', '1 chilla', 80,
 125.0, 7.0, 16.5, 3.5, 3.2,
 'sheeta', 1, '["astringent","sweet"]', '["light","nourishing"]',
 0, -1, -1,
 'Add grated ginger and paneer filling for an ideal tridoshic protein breakfast.', 'morning', 0, '["dal","protein","breakfast","light"]'),

('Besan Chilla', 'बेसन चीला', 'besan-chilla', '["gram flour pancake","besan puda"]', 'breakfast', '1 chilla', 85,
 140.0, 6.2, 17.5, 5.0, 3.0,
 'ushna', 1, '["astringent","pungent"]', '["dry","warming"]',
 0, 1, -1,
 'Toss with chopped coriander and ajwain to ease dry gram flour digestion.', 'morning', 0, '["gram_flour","protein","breakfast"]'),

('Oats Daliya', 'ओट्स दलिया', 'oats-daliya', '["vegetable oats","oats porridge"]', 'breakfast', '1 bowl', 180,
 160.0, 5.5, 28.0, 3.2, 4.8,
 'sheeta', 1, '["sweet"]', '["unctuous","fibrous"]',
 -1, -1, 1,
 'Season with cumin and turmeric; helps cleanse bowel transit.', 'morning', 0, '["grain","breakfast","fiber"]'),

-- 6. Snacks & Chaat
('Samosa', 'समोसा', 'samosa', '["aloo samosa","punjabi samosa"]', 'snack_chaat', '1 pc', 85,
 260.0, 4.0, 28.0, 14.5, 2.0,
 'ushna', 2, '["pungent","salty"]', '["heavy","deep_fried","dry"]',
 -1, 2, 2,
 'Pair with digestive saunth (dry ginger tamarind) chutney; never drink ice water right after.', 'evening', 0, '["fried","deep_fried","snack","salty_savory"]'),

('Kachori (Khasta)', 'खस्ता कचौरी', 'khasta-kachori', '["dal kachori","pyaaz kachori"]', 'snack_chaat', '1 pc', 75,
 285.0, 5.0, 26.0, 17.5, 2.2,
 'ushna', 2, '["pungent","salty"]', '["heavy","deep_fried"]',
 0, 2, 2,
 'Take warm herbal green tea or roasted ajwain water to mitigate deep frying load.', 'evening', 0, '["fried","deep_fried","snack","salty_savory"]'),

('Pav Bhaji', 'पाव भाजी', 'pav-bhaji', '["mumbai pav bhaji","butter pav bhaji"]', 'snack_chaat', '1 plate (2 pav + bhaji)', 250,
 450.0, 9.0, 58.0, 20.0, 5.5,
 'ushna', 2, '["sour","pungent","salty"]', '["heavy","spicy","oily"]',
 -1, 2, 1,
 'Squeeze generous fresh lemon juice to assist pancreatic fat emulsification.', 'evening', 0, '["heavy","spicy","street_food","salty_savory"]'),

('Pani Puri (6 pcs)', 'पानी पूरी (6 पीस)', 'pani-puri', '["golgappe","puchka","water balls"]', 'snack_chaat', '6 pcs', 150,
 180.0, 3.0, 30.0, 5.5, 2.5,
 'ushna', 1, '["sour","pungent","salty"]', '["light","appetizing"]',
 -1, 2, -1,
 'Prepared with mint, hing, and black salt to kindle digestive fire (Dipana).', 'evening', 0, '["street_food","sour","snack"]'),

('Khaman Dhokla', 'खमन ढोकला', 'khaman-dhokla', '["gujarati dhokla","steamed dhokla"]', 'snack_chaat', '2 pcs', 100,
 145.0, 4.5, 23.0, 4.0, 2.0,
 'sheeta', 1, '["sweet","sour","salty"]', '["light","steamed","fermented"]',
 0, 1, 0,
 'Steamed and spongy; tempered with mustard seeds and green chillies.', 'morning', 0, '["steamed","fermented","snack","light"]'),

('Roasted Makhana', 'रोस्टेड मखाना', 'roasted-makhana', '["fox nuts","lotus seeds","phool makhana"]', 'snack_chaat', '1 bowl', 35,
 120.0, 3.5, 22.0, 2.5, 2.6,
 'sheeta', 1, '["sweet","astringent"]', '["light","dry"]',
 1, -1, -1,
 'Roast in A2 cow ghee with rock salt and black pepper; superb light kidney & heart tonic.', 'anytime', 0, '["healthy","snack","tridoshic"]'),

('Bhel Puri', 'भेल पूरी', 'bhel-puri', '["mumbai bhel","sukha bhel"]', 'snack_chaat', '1 plate', 130,
 190.0, 4.5, 36.0, 3.5, 3.0,
 'sheeta', 1, '["sweet","sour","pungent"]', '["light","dry"]',
 1, 1, -1,
 'Rich in puffed rice; add pomegranate kernels and fresh coriander for cooling touch.', 'evening', 0, '["snack","street_food","light"]'),

-- 7. Dairy & Drinks
('Plain Curd (Dahi)', 'ताजा दही', 'plain-curd', '["yogurt","dahi","plain yogurt"]', 'dairy_drink', '1 katori', 150,
 95.0, 4.8, 6.5, 5.5, 0.0,
 'ushna', 1, '["sour","sweet"]', '["heavy","unctuous","abhishyandi"]',
 -1, 1, 2,
 'Add roasted jeera powder and rock salt; avoid consuming after sunset.', 'afternoon', 1, '["curd","dairy","dairy_milk_curd"]'),

('Jeera Buttermilk (Chaas)', 'जीरा छाछ', 'jeera-buttermilk', '["chaas","mattha","takra"]', 'dairy_drink', '1 glass', 200,
 55.0, 3.2, 4.8, 2.2, 0.2,
 'sheeta', 1, '["sour","astringent"]', '["light","digestive"]',
 -1, -1, -1,
 'Churned with water and roasted cumin; classical Ayurvedic nectar (Takra) for all gut issues.', 'afternoon', 0, '["buttermilk","dairy","digestive","cooling"]'),

('Sweet Lassi', 'मीठी लस्सी', 'sweet-lassi', '["punjabi lassi","sweet curd drink"]', 'dairy_drink', '1 glass', 250,
 220.0, 6.5, 32.0, 7.5, 0.0,
 'sheeta', 1, '["sweet"]', '["heavy","cooling","nourishing"]',
 -1, -1, 2,
 'Top with crushed green cardamom and saffron; consume at noon during hot weather.', 'afternoon', 1, '["curd","dairy","sweet","heavy","dairy_milk_curd"]'),

('Masala Chai', 'मसाला चाय', 'masala-chai', '["indian tea","adrak elaichi chai","chai"]', 'dairy_drink', '1 cup', 120,
 85.0, 2.5, 12.0, 3.0, 0.0,
 'ushna', 2, '["pungent","sweet","astringent"]', '["stimulating","heating"]',
 -1, 2, -1,
 'Infused with ginger, cardamom, and clove; stimulates Agni but restrict if acidity is high.', 'morning', 0, '["tea","spicy","heating","milk","salty_savory"]'),

('Warm Milk with Cardamom', 'गुनगुना दूध (इलायची)', 'warm-milk-cardamom', '["hot milk","boiled milk"]', 'dairy_drink', '1 glass', 200,
 135.0, 6.5, 9.8, 7.2, 0.0,
 'sheeta', 1, '["sweet"]', '["heavy","unctuous","nourishing"]',
 -1, -1, 1,
 'Boil with crushed cardamom and nutmeg; promotes deep sound sleep and calm Vata.', 'evening', 0, '["milk","dairy","dairy_milk_curd","cooling"]'),

('Haldi Doodh (Golden Turmeric Milk)', 'हल्दी दूध', 'haldi-doodh', '["golden milk","turmeric latte"]', 'dairy_drink', '1 glass', 200,
 145.0, 6.6, 10.5, 7.5, 0.3,
 'ushna', 1, '["sweet","bitter","pungent"]', '["warming","healing"]',
 -1, 0, 0,
 'Add a pinch of black pepper to maximize turmeric curcumin bioavailability and dispel mucus.', 'evening', 0, '["milk","dairy","turmeric","dairy_milk_curd"]'),

('Tender Coconut Water', 'नारियल पानी', 'tender-coconut-water', '["daak","nariyal pani","coconut water"]', 'dairy_drink', '1 coconut (250ml)', 250,
 48.0, 1.5, 9.5, 0.5, 1.1,
 'sheeta', 3, '["sweet"]', '["light","cooling","hydrating"]',
 0, -2, 0,
 'Superb Pitta pacifier; instant natural electrolyte balance.', 'morning', 0, '["coconut","cooling","hydration","beverage"]'),

('Nimbu Pani (Shikanji)', 'नींबू पानी (शिकंजी)', 'nimbu-pani', '["lemon water","shikanji","lemonade"]', 'dairy_drink', '1 glass', 200,
 65.0, 0.4, 16.0, 0.1, 0.4,
 'sheeta', 1, '["sour","sweet","salty"]', '["light","digestive"]',
 -1, 1, -1,
 'Add roasted cumin and black salt (Kala Namak) to kindle sluggish digestive fire.', 'anytime', 0, '["citrus","sour","sour_fruit","digestive"]'),

-- 8. Fruits & Sweets
('Banana (Kela)', 'पका केला', 'banana', '["kela","ripe banana"]', 'fruit', '1 medium banana', 100,
 90.0, 1.2, 23.0, 0.3, 2.6,
 'sheeta', 1, '["sweet","astringent"]', '["heavy","unctuous"]',
 -1, -1, 1,
 'Do not eat with milk or curd; sprinkle a pinch of cardamom to balance Kapha.', 'morning', 1, '["banana","fruit","sweet"]'),

('Mango (Aam)', 'पका आम', 'mango', '["aam","ripe mango","alphonso"]', 'fruit', '1 cup sliced', 150,
 105.0, 1.0, 26.0, 0.5, 2.4,
 'ushna', 1, '["sweet"]', '["heavy","nourishing"]',
 -1, 1, 1,
 'Soak mangoes in water for 1 hour before eating to extract excess field heat.', 'afternoon', 0, '["mango","fruit","sweet"]'),

('Watermelon (Tarbooz)', 'तरबूज', 'watermelon', '["tarbooz","water melon"]', 'fruit', '1 slice / cup', 150,
 45.0, 0.9, 11.5, 0.2, 0.6,
 'sheeta', 3, '["sweet"]', '["light","cooling","cleansing"]',
 1, -2, 0,
 'Eat alone on an empty stomach; never combine with grains, milk, or salty food.', 'morning', 1, '["fruit","cooling","watery"]'),

('Pomegranate (Anaar)', 'अनार', 'pomegranate', '["anaar","pomegranate seeds"]', 'fruit', '1 katori', 100,
 83.0, 1.7, 18.5, 1.2, 4.0,
 'sheeta', 1, '["sweet","astringent","sour"]', '["light","cardioprotective"]',
 0, -2, -1,
 'Exceptional Rakta-pitta (blood purifier) fruit praised in Charaka Samhita.', 'anytime', 0, '["fruit","tridoshic","astringent"]'),

('Amla (Indian Gooseberry)', 'आंवला', 'amla', '["indian gooseberry","amla fruit"]', 'fruit', '2 fruits', 50,
 22.0, 0.5, 5.0, 0.1, 1.8,
 'sheeta', 2, '["sour","astringent","sweet","bitter","pungent"]', '["light","rasayana"]',
 -1, -1, -1,
 'Contains 5 of 6 tastes (all except salty); premier Rasayana for longevity and Agni.', 'morning', 0, '["sour_fruit","superfood","tridoshic"]'),

('Gulab Jamun (1 pc)', 'गुलाब जामुन', 'gulab-jamun', '["gulabjamun","jamun sweet"]', 'sweet', '1 pc', 50,
 175.0, 2.5, 26.0, 7.0, 0.2,
 'ushna', 1, '["sweet"]', '["heavy","deep_fried","unctuous"]',
 -1, 1, 2,
 'Chew green cardamom seeds or sip warm water to digest dense sugar syrup.', 'afternoon', 0, '["sweet","fried","heavy","dairy"]'),

('Rice Kheer', 'चावल की खीर', 'rice-kheer', '["chawal ki kheer","payasam","rice pudding"]', 'sweet', '1 katori', 150,
 210.0, 5.2, 32.0, 6.8, 0.4,
 'sheeta', 1, '["sweet"]', '["heavy","cooling","nourishing"]',
 -1, -1, 2,
 'Cook with green cardamom, strands of saffron, and crushed almonds to kindle digestive fire.', 'afternoon', 0, '["sweet","milk","dairy","rice"]');

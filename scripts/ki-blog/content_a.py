# Articles 1-4. Plain HTML bodies. No em dashes anywhere.
CALC = '<a href="/nine-star-ki/">Nine Star Ki calculator</a>'

A = []

A.append(dict(
slug="what-is-nine-star-ki",
kicker="Nine Star Ki Basics",
title="What Is Nine Star Ki? A Beginner's Guide to Japanese Astrology",
desc="Nine Star Ki (Kyusei Kigaku) gives every birth year a number from 1 to 9, with an element and a personality profile. Learn how it works and how to find yours.",
minutes=6,
quick="Nine Star Ki (Kyusei Kigaku) is a traditional East Asian system that gives every birth year a number from 1 to 9. Each number has an element, a personality profile, and a place in a repeating nine-year cycle. It is a symbolic tool for reflection, not a scientific prediction.",
sections=[
("Where does Nine Star Ki come from?", """
<p>Nine Star Ki is the Western name for <strong>Kyusei Kigaku</strong>, a Japanese phrase that roughly means "nine star spirit study." Its roots go back to older Chinese cosmology, especially the <strong>Lo Shu square</strong>, a three by three grid of the numbers 1 to 9 in which every row, column, and diagonal adds up to 15. Tradition says the pattern first appeared on the back of a turtle that emerged from the Luo River.</p>
<p>The Lo Shu square sits behind Chinese feng shui, the I Ching, and the five element tradition. Nine Star Ki takes that same nine-number map and uses it to describe people, years, and months. Its modern form took shape in Japan and later spread to the West, where it is often taught alongside macrobiotics, feng shui, and astrology. You can read more about that Western history in our article on <a href="/blog/michio-kushi-nine-star-ki-macrobiotics.html">Michio Kushi and Nine Star Ki</a>.</p>
"""),
("How do the nine numbers work?", """
<p>Every birth year belongs to one of nine "stars," numbered 1 to 9. The numbers move in a descending order from one year to the next, so a person born one year after a 5 is a 4, and the year after a 1 returns to 9. That is why the cycle repeats every nine years.</p>
<p>Each number is paired with a color, an element, and a trait pattern. The color names are part of the tradition and are used as the type names: White Water for 1, Black Earth for 2, Green Thunder for 3, and so on. Number 5 sits at the center of the square, which is why Yellow Earth is described as "the center of the circle."</p>
<p>Most people start with their <strong>year number</strong>, sometimes called the principal number. Many practitioners also look at a <strong>month number</strong>, which describes how you behave in close, private settings, and a yearly <strong>forecast star</strong>, which shows the theme of the year you are living through.</p>
"""),
("What are the nine Ki types?", """
<div class="table-wrap"><table>
<thead><tr><th>Number</th><th>Type</th><th>Element</th><th>Short description</th></tr></thead>
<tbody>
<tr><td>1</td><td><a href="/nine-star-ki/1-white-water/">White Water</a></td><td>Water</td><td>The adaptable listener</td></tr>
<tr><td>2</td><td><a href="/nine-star-ki/2-black-earth/">Black Earth</a></td><td>Earth</td><td>The caretaker</td></tr>
<tr><td>3</td><td><a href="/nine-star-ki/3-green-thunder/">Green Thunder</a></td><td>Wood</td><td>The starter</td></tr>
<tr><td>4</td><td><a href="/nine-star-ki/4-green-wind/">Green Wind</a></td><td>Wood</td><td>The connector</td></tr>
<tr><td>5</td><td><a href="/nine-star-ki/5-yellow-earth/">Yellow Earth</a></td><td>Earth</td><td>The center of the circle</td></tr>
<tr><td>6</td><td><a href="/nine-star-ki/6-white-heaven/">White Heaven</a></td><td>Metal</td><td>The principled leader</td></tr>
<tr><td>7</td><td><a href="/nine-star-ki/7-red-lake/">Red Lake</a></td><td>Metal</td><td>The joyful communicator</td></tr>
<tr><td>8</td><td><a href="/nine-star-ki/8-white-mountain/">White Mountain</a></td><td>Earth</td><td>The builder at the turning point</td></tr>
<tr><td>9</td><td><a href="/nine-star-ki/9-purple-fire/">Purple Fire</a></td><td>Fire</td><td>The visionary</td></tr>
</tbody></table></div>
<p>Notice that three numbers (2, 5, and 8) share the Earth element, and two each share Wood (3 and 4) and Metal (6 and 7). Water (1) and Fire (9) have one number each. We explain what that means in our guide to the <a href="/blog/nine-star-ki-five-elements.html">five elements in Nine Star Ki</a>.</p>
"""),
("What is Nine Star Ki used for?", """
<p>People use it as a framework for self-reflection. A Ki number gives you a vocabulary for strengths, blind spots, work style, money habits, and the way you tend to act in relationships. The yearly cycle gives you a way to ask, "What kind of year is this for me, and how can I work with it?"</p>
<p>It is worth being honest about its limits. Nine Star Ki is a <strong>traditional symbolic system</strong>. It has not been validated by scientific research, and it cannot tell you what will happen to you. Treat it the way you might treat a journaling prompt: useful when it helps you notice something real about yourself, and easy to set aside when it does not. Nothing here is medical, financial, or psychological advice.</p>
"""),
("How do I find my number?", """
<p>You can find your Nine Star Ki number in under a minute. Add the digits of your birth year until one digit remains, subtract that digit from 11, and remember that anyone born before about February 4 counts as part of the previous year. Our step by step guide, <a href="/blog/how-to-calculate-nine-star-ki-number.html">how to calculate your Nine Star Ki number</a>, walks through examples. Or skip the math and use the free """ + CALC + """.</p>
"""),
],
faq=[
("Is Nine Star Ki the same as Chinese astrology?", "No. It shares roots with Chinese cosmology, but Chinese astrology uses a twelve animal zodiac. Nine Star Ki uses nine numbered stars, five elements, and a nine-year cycle, and its modern form developed in Japan."),
("What does Kyusei Kigaku mean?", "Kyusei Kigaku is the Japanese name for Nine Star Ki. It roughly translates to nine star spirit study."),
("Does Nine Star Ki depend on gender?", "The main year number does not. It is calculated from the birth year only, adjusted for the solar new year in early February. Do not confuse it with the feng shui Kua number, which uses a different, gender based formula."),
("Is Nine Star Ki scientifically proven?", "No. It is a traditional symbolic system used for reflection and entertainment, not a scientifically validated method."),
],
related=["how-to-calculate-nine-star-ki-number","nine-star-ki-five-elements","nine-star-ki-vs-life-path-number"],
))

A.append(dict(
slug="how-to-calculate-nine-star-ki-number",
kicker="Nine Star Ki Basics",
title="How to Calculate Your Nine Star Ki Number (With Examples and a Lookup Table)",
desc="Calculate your Nine Star Ki number in three steps: reduce your birth year, subtract from 11, and adjust for the February 4 cutoff. Worked examples and a year table included.",
minutes=6,
quick="To find your Nine Star Ki number, add the digits of your birth year until one digit remains, then subtract that digit from 11 (a result of 10 counts as 1). If you were born in January or before about February 4, use the previous year. Gender does not change the result.",
sections=[
("The three step method", """
<ol>
<li><strong>Adjust the year if needed.</strong> The Ki year follows the solar new year, which falls on February 3 to 5. If you were born in January or before about February 4, use the previous calendar year.</li>
<li><strong>Add the digits.</strong> Add every digit of that year, and keep adding until one digit remains.</li>
<li><strong>Subtract from 11.</strong> Take 11 minus that single digit. If the answer is 10, your number is 1.</li>
</ol>
<p>The result is a number from 1 to 9. That is your main Nine Star Ki number, also called your year star or principal number.</p>
"""),
("Worked example: born July 20, 1983", """
<p>The birthday falls after February 4, so use 1983. Add the digits: 1 + 9 + 8 + 3 = 21, and 2 + 1 = 3. Subtract from 11: 11 &minus; 3 = 8. The number is <strong>8, White Mountain</strong>. Read more in the <a href="/nine-star-ki/8-white-mountain/">White Mountain profile</a>.</p>
"""),
("Worked example: born January 10, 1990", """
<p>This birthday falls before February 4, so use the previous year, 1989. Add the digits: 1 + 9 + 8 + 9 = 27, and 2 + 7 = 9. Subtract from 11: 11 &minus; 9 = 2. The number is <strong>2, Black Earth</strong>, not the 1 that a 1990 birth year would give. This early year adjustment is the most common reason people get the wrong number.</p>
"""),
("Worked example: the result is 10", """
<p>Take 1990 with a birthday in June. 1 + 9 + 9 + 0 = 19, and 1 + 9 = 10, and 1 + 0 = 1. Subtract from 11: 11 &minus; 1 = 10. Because a result of 10 counts as 1, the number is <strong>1, White Water</strong>.</p>
"""),
("Why does February 4 matter?", """
<p>Nine Star Ki follows the solar calendar rather than the January 1 calendar. The new Ki year begins at the start of spring in the traditional Chinese solar calendar, usually February 3, 4, or 5 depending on the year. The exact moment shifts slightly from year to year, so if you were born on February 3, 4, or 5, the safest approach is to check the exact moment of the solar new year for your birth year. Our <a href="/nine-star-ki/">calculator</a> uses February 4 as its cutoff and flags dates close to it.</p>
"""),
("Birth year lookup table", """
<p>This table lists the Ki number for each birth year from 1950 to 2010, assuming a birthday on or after February 4. For January or early February births, use the row for the previous year.</p>
{{LOOKUP}}
"""),
("Common mistakes to avoid", """
<ul>
<li><strong>Ignoring the February cutoff.</strong> A January birthday belongs to the previous Ki year.</li>
<li><strong>Using a gender based formula.</strong> Some online tools mix up the Nine Star Ki year number with the feng shui Kua number, which does depend on gender. The main Ki number does not.</li>
<li><strong>Forgetting that 10 means 1.</strong> If your subtraction lands on 10, write 1.</li>
</ul>
<p>Once you have your number, learn what it means in our <a href="/blog/what-is-nine-star-ki.html">beginner's guide to Nine Star Ki</a>, or open your type page from the <a href="/nine-star-ki/#types">list of nine types</a>.</p>
"""),
],
faq=[
("What is my Nine Star Ki number if I was born in 1985?", "For a birthday on or after February 4, 1985: 1 + 9 + 8 + 5 = 23, and 2 + 3 = 5. Then 11 minus 5 equals 6, so the number is 6, White Heaven. For a birthday in January 1985, use 1984, which gives 7, Red Lake."),
("What if my birthday is on February 3, 4, or 5?", "The solar new year can fall on any of these dates. If you were born on one of them, check the exact moment of the solar new year for your birth year. Dates before it use the previous year."),
("Does gender change my Nine Star Ki number?", "No. The main number comes from the birth year only. The feng shui Kua number is a separate calculation that does use gender."),
("Can I calculate it for a year after 2000?", "Yes. The same method works. For 2000, 2 + 0 + 0 + 0 = 2, and 11 minus 2 equals 9, so the number is 9, Purple Fire."),
],
related=["what-is-nine-star-ki","nine-star-ki-vs-life-path-number","nine-star-ki-2027-forecast"],
))

A.append(dict(
slug="nine-star-ki-vs-life-path-number",
kicker="Nine Star Ki and Numerology",
title="Nine Star Ki vs Life Path Number: What Is the Difference?",
desc="Nine Star Ki and the numerology life path number both give you a 1 to 9 number, but they use different math and answer different questions. Here is how they compare.",
minutes=6,
quick="Both systems produce a number from 1 to 9, but they work differently. Your life path number comes from your full birth date and allows master numbers 11, 22, and 33. Your Nine Star Ki number comes from your birth year, adjusted for the solar new year, and links to an element and a nine-year cycle.",
sections=[
("How each number is calculated", """
<p>The <a href="/blog/how-to-calculate-life-path-number.html">life path number</a> in Western numerology adds the month, day, and year of birth, reducing each part, then reducing the total to a single digit unless it is a master number (11, 22, or 33).</p>
<p>The Nine Star Ki number uses only the <strong>birth year</strong>. You reduce the year to one digit, subtract from 11, and adjust for the solar new year in early February. Birth month and day only matter for the early year adjustment and for the separate month number.</p>
<div class="table-wrap"><table>
<thead><tr><th></th><th>Life path number</th><th>Nine Star Ki number</th></tr></thead>
<tbody>
<tr><td>Input</td><td>Full birth date</td><td>Birth year (with the February 4 adjustment)</td></tr>
<tr><td>Possible results</td><td>1 to 9, plus 11, 22, 33</td><td>1 to 9</td></tr>
<tr><td>Origin</td><td>Western numerology tradition</td><td>East Asian cosmology (Lo Shu, five elements)</td></tr>
<tr><td>Calendar</td><td>Calendar year</td><td>Solar new year, early February</td></tr>
<tr><td>Adds</td><td>Life purpose and lessons</td><td>Element, yearly cycle, month character</td></tr>
</tbody></table></div>
"""),
("A worked comparison", """
<p>Take someone born on May 12, 1983. For the life path number, reduce the month (5), the day (1 + 2 = 3), and the year (1 + 9 + 8 + 3 = 21, which reduces to 3). Then 5 + 3 + 3 = 11, a master number.</p>
<p>For Nine Star Ki, use 1983: the digits reduce to 3, and 11 &minus; 3 = 8. The number is 8, White Mountain, an Earth type. The two numbers do not match, and they are not supposed to. They describe different things.</p>
"""),
("What each system is good at", """
<p>Life path numerology is a good fit when you want a theme for your whole life: a sense of purpose, lessons you keep meeting, and the energy you came to develop. Our article on <a href="/blog/birth-date-personality-life-purpose.html">what your birth date reveals</a> goes deeper on that.</p>
<p>Nine Star Ki is stronger on <strong>practical, repeating structure</strong>. Because it is built on elements and a nine-year rhythm, it can say something about how you respond to pressure, how you get along with different types, and what kind of year you are in. The <a href="/blog/personal-year-number-2027.html">numerology personal year</a> does something similar, but Nine Star Ki ties each year to your own number and element.</p>
"""),
("Can you use both together?", """
<p>Yes, and many people do. A simple way to combine them: use your life path number as your long-term theme, use your Ki number and element as your working style, and use the yearly cycles in both systems as a planning prompt. If the two descriptions agree, that is useful confirmation. If they disagree, treat the difference as a question to explore rather than a contradiction.</p>
<p>Keep in mind that both are symbolic systems. Neither is a scientific measurement, and neither replaces professional advice. Find your Ki number with the free """ + CALC + """, then compare it with your life path number.</p>
"""),
],
faq=[
("Is Nine Star Ki a form of numerology?", "It uses numbers, but it is a separate East Asian system built on the Lo Shu square and five elements. Western numerology uses a different tradition, with letter values and master numbers."),
("Which one is more accurate?", "Neither has been scientifically validated. They are symbolic tools. Which one feels more useful depends on the questions you are asking."),
("Why are my life path number and Ki number different?", "They use different inputs and different calendars. Life path uses your full birth date, while Nine Star Ki uses your birth year with a solar new year cutoff."),
("Do master numbers exist in Nine Star Ki?", "No. Nine Star Ki only uses the numbers 1 to 9."),
],
related=["what-is-nine-star-ki","how-to-calculate-nine-star-ki-number","nine-star-ki-2027-forecast"],
))

A.append(dict(
slug="nine-star-ki-five-elements",
kicker="Nine Star Ki Elements",
title="The Five Elements in Nine Star Ki: Water, Wood, Fire, Earth, and Metal",
desc="Every Nine Star Ki number belongs to one of five elements. Learn which numbers share each element and how the generating and controlling cycles affect your year.",
minutes=6,
quick="Nine Star Ki assigns each number to one of five elements: Water (1), Earth (2, 5, 8), Wood (3, 4), Fire (9), and Metal (6, 7). Elements interact in a generating cycle that supports and a controlling cycle that pressures, which is how the system describes both relationships and yearly energy.",
sections=[
("Which numbers belong to which element?", """
<div class="table-wrap"><table>
<thead><tr><th>Element</th><th>Numbers</th><th>Types</th><th>Core theme</th></tr></thead>
<tbody>
<tr><td>Water</td><td>1</td><td>White Water</td><td>Depth, adaptability, listening</td></tr>
<tr><td>Wood</td><td>3, 4</td><td>Green Thunder, Green Wind</td><td>Growth, initiative, movement</td></tr>
<tr><td>Fire</td><td>9</td><td>Purple Fire</td><td>Vision, visibility, inspiration</td></tr>
<tr><td>Earth</td><td>2, 5, 8</td><td>Black Earth, Yellow Earth, White Mountain</td><td>Stability, care, grounding</td></tr>
<tr><td>Metal</td><td>6, 7</td><td>White Heaven, Red Lake</td><td>Structure, refinement, communication</td></tr>
</tbody></table></div>
<p>Elements are symbolic categories, not literal substances. Think of them as five styles of energy. Two people with the same element often share a flavor of temperament, even when their numbers differ. For example, a 2, a 5, and an 8 are all Earth, but the caretaker, the center of the circle, and the builder at the turning point each express it differently.</p>
"""),
("The generating (supporting) cycle", """
<p>In the generating cycle, each element feeds the next one:</p>
<ul>
<li><strong>Wood</strong> feeds <strong>Fire</strong></li>
<li><strong>Fire</strong> creates <strong>Earth</strong> (ash becomes soil)</li>
<li><strong>Earth</strong> bears <strong>Metal</strong></li>
<li><strong>Metal</strong> carries <strong>Water</strong></li>
<li><strong>Water</strong> nourishes <strong>Wood</strong></li>
</ul>
<p>When the year's element feeds yours, tradition says you can expect more support, momentum, and ease than usual. When your element feeds the year's element, you may give more than you get, so it helps to protect your energy and set limits.</p>
"""),
("The controlling (pressuring) cycle", """
<p>In the controlling cycle, each element restrains another:</p>
<ul>
<li><strong>Wood</strong> breaks up <strong>Earth</strong></li>
<li><strong>Earth</strong> dams <strong>Water</strong></li>
<li><strong>Water</strong> puts out <strong>Fire</strong></li>
<li><strong>Fire</strong> melts <strong>Metal</strong></li>
<li><strong>Metal</strong> cuts <strong>Wood</strong></li>
</ul>
<p>When the year's element controls yours, the year can feel like pressure or friction. That is not automatically bad. Friction often shows you where you have been coasting, and many people do their most useful growth in those years.</p>
"""),
("How to use your element", """
<p>Start with the element of your own number, then ask three simple questions:</p>
<ol>
<li><strong>What does my element do well?</strong> Use that strength on purpose.</li>
<li><strong>What element supports me?</strong> Notice which people and environments feel like that, and spend more time there.</li>
<li><strong>What element pressures me?</strong> Expect friction there and plan for it, without blaming yourself or the other person.</li>
</ol>
<p>The same cycles show up in <a href="/blog/nine-star-ki-compatibility.html">Nine Star Ki compatibility</a> and in your <a href="/blog/nine-star-ki-2027-forecast.html">2027 forecast</a>. Find your element by looking up your number with the """ + CALC + """.</p>
"""),
],
faq=[
("How many elements are in Nine Star Ki?", "Five: Water, Wood, Fire, Earth, and Metal. Nine numbers are spread across them, with Earth holding three numbers and Water and Fire holding one each."),
("Which element is number 5?", "Number 5, Yellow Earth, belongs to Earth and sits at the center of the Lo Shu square."),
("Is a controlling cycle bad?", "Not necessarily. It describes friction or pressure, which can feel uncomfortable but is often where growth happens."),
("Are the five elements the same as the Western four elements?", "No. The Western tradition uses Fire, Earth, Air, and Water. The East Asian five element system adds Wood and Metal, uses Earth as a central element, and has no Air."),
],
related=["nine-star-ki-compatibility","what-is-nine-star-ki","nine-star-ki-2027-forecast"],
))

/*
 * AHSMC Round 2 (Part II) problems, copied from the official papers linked at
 * https://www.ualberta.ca/en/mathematical-and-statistical-sciences/outreach/alberta-high-school-math-competition/past-questions-solutions.html
 *
 * Format of a problem's `text`:
 *   - paragraphs are separated by a blank line
 *   - a line starting with (a), (b), (i), ... is a part of the problem
 *   - $...$ is inline math, $$...$$ is display math (KaTeX)
 *   - **...** is bold
 * `fig` is an optional list of diagrams shown after the text.
 * `topic` is our own tag (A = Algebra, C = Combinatorics, G = Geometry, N = Number Theory), not the contest's.
 * `solution` will be added later.
 */
window.AHSMC_PAPERS = [
  {
    year: 2026, season: '2025/26', date: 'February 4, 2026',
    source: 'https://drive.google.com/file/d/1sciz6YHhx091FQdrIR8noReWmO9PWJZb/view',
    problems: [
      { topic: 'N', text: String.raw`Suppose that $A, B$ are non-zero digits and that
$$\overline{AB}\times A\times B=\overline{BBB}\,,$$
where $\overline{AB}$ denotes the two-digit number with the tens digit $A$ and the ones digit $B$ and $\overline{BBB}$ denotes the three-digit number with all digits equal to $B$.

Find $A$ and $B$.` },
      { topic: 'C', text: String.raw`How many 5-digit numbers have the property that they contain at least 3 digits in a row of the same parity?` },
      { topic: 'A', text: String.raw`(a) Find a function $f$ from the set of real numbers to the set of real numbers such that for every real number $x$, the following equation holds: $$f(f(x))+f(x)=2x+2\,.$$
(b) Show that there is no function $f$ from the set of positive integers to the set of positive integers such that for every positive integer $n$, the following equation holds: $$f(f(n))+f(n)=2n+2\,.$$` },
      { topic: 'G', text: String.raw`In a convex quadrilateral $MNPQ$, it is given that $MN=4$, $PQ=5$, $\angle MQN=\angle QPN$ and that $\angle QNM=\angle QNP+\angle QPN$.

Find $MQ$.` },
      { topic: 'A', text: String.raw`A collector has a certain number of rare coins and wants to give them to his $N$ friends.

The first friend takes $1/10$ of the coins plus one coin, the second friend takes $1/10$ of what remains plus two coins, the third friend takes $1/10$ of what remains plus three coins, and this pattern continues for all the friends. Thus the last friend takes $1/10$ of the remaining coins plus $N$ coins, which are all the remaining coins. How many coins did the collector start with, and how many friends does he have?` },
    ],
  },
  {
    year: 2025, season: '2024/25', date: 'February 5, 2025',
    source: 'https://drive.google.com/file/d/10OPC6XyMGVAx_1Ax660Md7LAw32AEjCg/view',
    problems: [
      { topic: 'N', text: String.raw`Find all positive integers $x<y<z$ with the property that
$$x^2+y^2=z^2\qquad\text{and}\qquad xy=48\,.$$` },
      { topic: 'N', text: String.raw`Anna writes on a piece of paper all the digits of $4^{2025}$. Then she writes all the digits of $25^{2025}$. How many digits did she write altogether?` },
      { topic: 'A', text: String.raw`Find all polynomials $P$ with non-negative integer coefficients, such that
$$P(1)=3\qquad\text{and}\qquad P(2)=37\,.$$` },
      { topic: 'C', text: String.raw`Minh has 21 jars of fruit, 19 small jars and two large jars, identical except for size. The jars are cylinders, all of radius 5 cm, and the small jars have height 14 cm while the large jars have height 20 cm. She also has a big cylindrical pot of radius 20 cm and height taller than the large jars. Minh first divides the 21 jars into three batches (not necessarily the same size), puts the first batch of jars into the pot, all standing up on the bottom of the pot, and adds just enough water to cover the jars. When she is done cooking these jars, she empties the pot and repeats the process with the second batch of jars and then again with the third batch. It turns out that the amount of water she adds to the pot is the same in all three cases. Find all possible ways the 21 jars could have been divided into three batches.` },
      { topic: 'G', text: String.raw`Let $ABCD$ be a convex quadrilateral such that $\angle DAB=\angle CBA$. The bisector of $\angle BCD$ meets the segment $AB$ at point $E$.
(a) Show that if $\angle CED=90^\circ$ then $CD=AD+BC$.
(b) Show that if $CD=AD+BC$ then $\angle CED=90^\circ$.` },
    ],
  },
  {
    year: 2024, season: '2023/24', date: 'February 7, 2024',
    source: 'https://drive.google.com/file/d/1wIFKFYvdpsKMjDjWUA0Uce4Id9vq4YPa/view',
    problems: [
      { topic: 'A', text: String.raw`Suppose that $f$ is a function from the set of all real numbers to itself so that the following condition is true:
$$f(x^2)+(f(x))^2=6,\quad\text{for all real numbers } x. \qquad (*)$$
(a) Find all constant functions $f$ so that $(*)$ holds.
(b) For all functions $f$ satisfying $(*)$, find all possible values of $f(0)+f(1)$.` },
      { topic: 'C', text: String.raw`A class of $b+g>2$ students, consisting of $b$ boys and $g$ girls, stand around a circle. Prove the following:
(a) If $b=g=5$, then there is a student whose neighbours are both girls.
(b) If $b+g$ is not divisible by 4, then there is a student whose neighbours are either two boys or two girls.` },
      { topic: 'A', text: String.raw`Suppose that $P(x)$ is a polynomial with real coefficients so that the polynomial
$$Q(x)=P\left(P(x)\right)-P(x)^{36}-x^{72}$$
has degree less than 72. Find all polynomials $P(x)$ so that this occurs, and find the degree of $Q(x)$ in each case.` },
      { topic: 'N', text: String.raw`(a) Find an infinite sequence $a_1<a_2<a_3<\dots$ of positive integers so that the equation $x^2+a_nx+a_{n+1}=0$ has an integer solution for every positive integer $n$.
(b) Suppose that $a$ and $b$ are positive integers, and put $a_n=an+b$ for each positive integer $n$. Show that the equation $x^2+a_nx+a_{n+1}=0$ has no integer solutions for any integer $n\ge 5$.` },
      { topic: 'G', text: String.raw`In triangle $ABC$ with $M$ the mid-point of $BC$, $\angle B=30^\circ$, $\angle A=45^\circ$ and $AM=1$. Find the perimeter of $\triangle ABC$.` },
    ],
  },
  {
    year: 2023, season: '2022/23', date: 'February 1, 2023',
    source: 'https://dochub.com/taraevans/B5LgrGvR0adQY3QK9MYq6j/2022-2023-part-ii-questions-pdf',
    problems: [
      { topic: 'A', text: String.raw`Find all functions $f:\mathbb{R}\to\mathbb{R}$ such that $f(1)=f(2)$ and $y^2f(x)-x^2f(y)=x^2y^2(y-x)$ for every $x, y$ in the set of real numbers $\mathbb{R}$.` },
      { topic: 'A', text: String.raw`Isaac and Shaan live by a lake that has a circular path going around it. Every day they run around the lake, starting at the same time at the same place. They don't run together, because Isaac runs at a constant speed of 5 km/hr, and always runs clockwise around the lake, whereas Shaan runs at a constant speed of at least 6 km/hr and some days he runs clockwise and some days counterclockwise. Strangely, every day after they start running, the first time Shaan passes Isaac always occurs at the same place on the path, regardless of which direction Shaan is running. Find all possible values of Shaan's speed.` },
      { topic: 'C', text: String.raw`Is it possible to colour the cells of a $10\times 10$ grid in red or blue such that every pair of cells which are symmetric with respect to the centre of the grid have different colours and also each row and each column has half of its cells coloured in red and the other half in blue?` },
      { topic: 'N', text: String.raw`Find the number of distinct positive integers in the sequence
$$\left\lfloor\frac{2023}{1}\right\rfloor,\ \left\lfloor\frac{2023}{2}\right\rfloor,\ \dots,\ \left\lfloor\frac{2023}{2023}\right\rfloor,$$
where $\lfloor x\rfloor$ represents the greatest integer that does not exceed $x$.` },
      { topic: 'G', text: String.raw`In the acute-angled triangle $ABC$, $M$ is the midpoint of $BC$. The tangent lines at $B$ and $C$ to the circle passing through all the vertices of $\triangle ABC$ intersect at point $T$. Show that $AT=2AM$ if and only if $\angle A=60^\circ$.` },
    ],
  },
  {
    year: 2022, season: '2021/22', date: 'February 2, 2022',
    source: 'https://dochub.com/taraevans/gDqeQZ6VzQNY7B9K0jLO4Y/2021-2022-part-ii-pdf',
    problems: [
      { topic: 'N', text: String.raw`Find all positive integers $n$ such that $n^2+n+19$ is the square of an integer.` },
      { topic: 'N', text: String.raw`Ajooni and Sagal live beside a lake that has a 10 km long circular path around it. One day they start from their house at the same time, Ajooni biking around the lake in one direction, and Sagal walking around the lake in the same direction. Ajooni's biking speed is $b$ km/hour, while Sagal's walking speed is $w$ km/hour, where $b>w$ are positive integers. So Ajooni goes faster than Sagal and will pass him over and over, if they keep going around the lake. They agree to stop whenever they both arrive back at their house at the same time.
(a) Prove that eventually Ajooni and Sagal will meet back at their house, regardless of the values of $b$ and $w$.
(b) Suppose that $b=15$ and $w=6$, and that Ajooni and Sagal leave their house at 9 AM. At what time do they meet back at their house and stop going around the lake?` },
      { topic: 'N', text: String.raw`Show that for any positive integer $n$ the number
$$\underbrace{111\ldots1}_{3^n\text{ digits}}$$
consisting of $3^n$ 1's, is divisible by $3^n$.` },
      { topic: 'G', text: String.raw`Let $B$ be a point on the segment $AC$ such that $B\neq A$ and $BA<BC$. Point $M$ is on the perpendicular bisector of $AC$ such that $\angle AMB$ is as large as possible. Find $\angle BMC$.` },
      { topic: 'C', text: String.raw`The numbers $1,2,\dots,63$ are placed on a 7 by 9 grid randomly, one number in each little square. Prove that you can always draw five L-shaped trominos on the grid so that no two of them overlap (but are allowed to touch along an edge), and so that, for each of the five trominos, the sum of the three numbers in it is at least 78. (An L-shaped tromino is a polygon made of three squares of the grid, connected edge-to-edge and having the shape of an L, but in any orientation. An example of a L-shaped tromino on the grid is given below.)`,
        fig: [{ src: 'img/2022-p5.svg', alt: 'An L-shaped tromino, and a 7 by 9 grid with an L-shaped tromino shaded in its top right corner', w: 330 }] },
    ],
  },
  {
    year: 2021, season: '2020/21', date: 'February 3, 2021',
    source: 'https://drive.google.com/file/d/1wSg8Oqxxapn6GoQ9EuOMuJhBxxWkQ28O/view',
    problems: [
      { topic: 'A', text: String.raw`(a) Find two different linear functions $f$ so that $f(f(x))=9x+36$ for all real numbers $x$.
(b) Find a linear function $f$ so that $f(f(f(x)))=8x+8$ for all real numbers $x$.` },
      { topic: 'A', text: String.raw`Let $a_1=\frac12$ and $a_{n+1}=a_n^2+a_n$, for all integers $n\ge 1$.
(a) Find the largest integer which is less than $\dfrac{1}{1+a_1}+\dfrac{1}{1+a_2}+\dfrac{1}{1+a_3}$.
(b) Find the largest integer which is less than $\dfrac{1}{1+a_1}+\dfrac{1}{1+a_2}+\dfrac{1}{1+a_3}+\dots+\dfrac{1}{1+a_{2021}}$.` },
      { topic: 'N', text: String.raw`Find the largest positive integer $b$ for which there exists a positive integer $N=a_ka_{k-1}\cdots a_0$, where $a_k, a_{k-1},\dots,a_0$ are the base-10 digits of $N$, such that
$$2N=a_0+a_1b+a_2b^2+\dots+a_kb^k.$$` },
      { topic: 'A', text: String.raw`The sum of three positive numbers is 10 and is equal to the sum of their reciprocals. If $a$ is one of these numbers then find the maximum possible value of $a+1/a$.` },
      { topic: 'G', text: String.raw`Triangle $ABC$ is given and let $\mathbb{C}_B, \mathbb{C}_C$ denote the circles through $A$ and tangent to $BC$ at $B$ and $C$, respectively. Let $r$ be the radius of the circle that is tangent to $\mathbb{C}_B$, $\mathbb{C}_C$ and to $BC$ at a point between $B$ and $C$. If $R$ is the radius of the circle passing through $A, B, C$, then show that $r\le\dfrac{R}{4}$ and specify when the equality occurs.` },
    ],
  },
  {
    year: 2020, season: '2019/20', date: 'February 5, 2020',
    source: 'https://www.ualberta.ca/en/mathematical-and-statistical-sciences/media-library/2019-2020-part-ii--questions.pdf',
    problems: [
      { topic: 'N', text: String.raw`Let $P(x)$ be a polynomial with integer coefficients. Show that if $P(\frac13)$ is an even integer then $P(3)$ will also be an even integer.` },
      { topic: 'N', text: String.raw`Find all functions $f(x)=\dfrac{47}{ax+b}$, where $a$ and $b$ are integers and $a>0$, so that $f(4)$ and $f(7)$ are both integers.` },
      { topic: 'C', text: String.raw`Consider all the subsets of $\{5,6,7,\dots,15\}$ having at least two elements. How many of these subsets have the property that the sum of the smallest and the largest element in the subset is 20?` },
      { topic: 'G', text: String.raw`$\triangle ABC$ has right angle at $A$. Point $D$ lies on $AB$, between $A$ and $B$, such that $3\angle ACD=\angle ACB$ and $BC=2BD$. Find the ratio $\dfrac{DB}{DA}$.` },
      { topic: 'A', text: String.raw`Let $b_0<c_0$ be real numbers such that the polynomial $f_0(x)=x^2+b_0x+c_0$ has two real roots $b_1<c_1$ (that is, $f_0(b_1)=f_0(c_1)=0$) and let $f_1(x)=x^2+b_1x+c_1$. If $f_1(x)$ has two real roots $b_2<c_2$, a new quadratic polynomial $f_2(x)=x^2+b_2x+c_2$ is constructed. The process is continued until the quadratic polynomial $f_{n-1}(x)=x^2+b_{n-1}x+c_{n-1}$, $b_{n-1}<c_{n-1}$ has two real roots $b_n<c_n$, but $f_n(x)=x^2+b_nx+c_n$, $n\ge 1$ has no real roots.
(a) Show that $n\le 3$.
(b) Show that $n=3$ is a possible value.` },
    ],
  },
  {
    year: 2019, season: '2018/19', date: 'February 6, 2019',
    source: 'https://drive.google.com/file/d/0B5b6n_Nz71-rQ2tENXgtMmFpOG81R3dqaW9YT056R1luQmtr/view',
    problems: [
      { topic: 'N', text: String.raw`Determine all solutions to the equation
$$\sqrt{10-mn}=2m-5n,$$
where $m$ and $n$ are positive integers.` },
      { topic: 'C', text: String.raw`A chess tournament is organized in a round-robin format, where each player has to play with each of the others exactly once. For each game one point is awarded to the winner, no points awarded to the losing player and if the game is drawn, each player receives $\frac12$ point. At the end of the tournament, no players have the same score, and the sum of the points of the players who are finished in the last four places is equal to the sum of the points of the other players. How many players participated in the tournament?` },
      { topic: 'N', text: String.raw`Let $f$ be a polynomial with integer coefficients and let $g(n)=f(1)+f(2)+\dots+f(n)$. Show that $g(n)+g(4n)+g(n+4)$ is even for every positive integer $n$.` },
      { topic: 'A', text: String.raw`Let $x_0, x_1, \cdots, x_n, \cdots$ be a sequence of real numbers such that $x_{n+1}\ge x_n^2+\frac16$, for all $n\ge 0$. Prove that $\sqrt{x_{n+3}}\ge x_n$, for any $n\ge 0$.` },
      { topic: 'G', text: String.raw`Find the lengths of the sides of $\triangle ABC$ of perimeter 28, if one of its median is divided by its inscribed circle in three equal parts.` },
    ],
  },
  {
    year: 2018, season: '2017/18', date: 'February 7, 2018',
    source: 'https://drive.google.com/file/d/0B5b6n_Nz71-rUW1qUTBxOEpqel84ajg2ZkhCQnpUOTFPcWhn/view',
    problems: [
      { topic: 'N', text: String.raw`The difference of two positive integers is 18. When we divide the larger of the two positive integers by the smaller, the quotient and remainder are equal. Find all the possible pairs of positive integers.` },
      { topic: 'A', text: String.raw`Let $\mathbb{Z}$ be the set of integers and $f:\mathbb{Z}\to\mathbb{Z}$ a function such that
$$f(f(x)+y)=x+f(y),\quad\text{for any integers } x \text{ and } y.$$
Show that $f(x+y)=f(x)+f(y)$ for any integers $x$ and $y$.` },
      { topic: 'N', text: String.raw`Prove that the numbers $26^n$ and $26^n+2^n$ have the same number of digits, for any non-negative integer $n$.` },
      { topic: 'C', text: String.raw`A collection of items weighing 3, 4 or 5 kg has a total weight of 120 kg. Prove that there is a subcollection of the items weighing exactly 60 kg.` },
      { topic: 'G', text: String.raw`Triangle $ABC$ has angle $BAC=80^\circ$ and angle $ACB=40^\circ$. $D$ is a point on the ray $BC$ beyond $C$ so that $CD=AB+BC+CA$. Find the angle $ADB$.` },
    ],
  },
  {
    year: 2017, season: '2016/17', date: 'February 1, 2017',
    source: 'https://drive.google.com/file/d/1rUxV9iIoCP8wiySXX-V18QRkMofP4C3M/view',
    problems: [
      { topic: 'A', text: String.raw`Suppose for some real numbers $x$, $y$ and $z$ the following equation holds:
$$2x^2+y^2+z^2=2x(y+z).$$
Prove we must have $x=y=z$.` },
      { topic: 'G', text: String.raw`Two robots R2 and D2 are at a point $O$ on an island. R2 can travel at a maximum 2 km/hr and D2 at a maximum of 1 km/hr. There are two treasures located on the island, and whichever robot gets to each treasure first gets to keep it (if both robots reach a treasure at the same time, neither one can keep it). One treasure is located at a point $P$ which is 1 km west of $O$. Suppose that the second treasure is located at a point $X$ which is somewhere on the straight line through $P$ and $O$ (but not at $O$). Find all such points $X$ so that R2 can get both treasures, no matter what D2 does.` },
      { topic: 'C', text: String.raw`One or more pieces of clothing are hanging on a clothesline. Each piece of clothing is held up by either 1, 2 or 3 clothespins. Let $a_1$ denote the number of clothespins holding up the first piece of clothing, $a_2$ the number of clothespins holding up the second piece of clothing, and so forth. You want to remove all the clothing from the line, obeying the following rules:
(i) you must remove the clothing in the order that they are hanging on the line;
(ii) you must remove either 2, 3 or 4 clothespins at a time, no more, no less;
(iii) all the pins holding up a piece of clothing must be removed at the same time.

Find all sequences $a_1, a_2, \dots, a_n$ of any length for which all the clothing can be removed from the line.` },
      { topic: 'G', text: String.raw`$ABCD$ is a convex quadrilateral such that $\angle BAC=15^\circ$, $\angle CAD=30^\circ$, $\angle ADB=90^\circ$ and $\angle BDC=45^\circ$. Find $\angle ACB$.` },
      { topic: 'N', text: String.raw`Find the minimum value of $|x+4y+7z|$ where $x, y, z$ are **non-equal** integers satisfying the equation
$$(x-y)(y-z)(z-x)=x+4y+7z.$$` },
    ],
  },
  {
    year: 2016, season: '2015/16', date: 'February 3, 2016',
    source: 'https://drive.google.com/file/d/165ayLlrPxqWnDzWg6ZRFP9aHq22FWq3Q/view',
    problems: [
      { topic: 'A', text: String.raw`Find all linear polynomials $f(x)=ax+b$, where $a$ and $b$ are real constants, satisfying $f(f(3))=3f(3)$ and $f(f(4))=4f(4)$.` },
      { topic: 'A', text: String.raw`(a) Alya adds the following sequence of numbers together, one number at a time: $1, 2, -3, -4, 5, 6, -7, -8, 9\ldots$, where the first two numbers are positive, the next two negative, the next two positive, and so on. Thus she gets the totals $1, 1+2, 1+2-3, 1+2-3-4, 1+2-3-4+5$, and so on. Prove that she will get zero infinitely often.
(b) Suppose instead Alya adds together the numbers $1, 2, 3, -4, -5, -6, 7, 8\ldots$ where the first three numbers are positive, the next three negative, the next three positive, and so on. Prove that she will **never** get zero as a sum.` },
      { topic: 'C', text: String.raw`In a rectangle of area 12 are placed 16 polygons, each of area 1. Show that among these polygons there are at least two which overlap in a region of area at least $\dfrac{1}{30}$.` },
      { topic: 'A', text: String.raw`Find all finite sets $M$ of real numbers such that, whenever a number $x$ is in $M$, then the number $x^2-3|x|+4$ is also in $M$. (Note that $|x|$ denotes the absolute value of the real number $x$.)` },
      { topic: 'G', text: String.raw`In $\triangle ABC$, $\widehat{A}$ is the largest angle and $M, N$ are points on the sides $[AB]$ and respectively $[AC]$ such that $\frac{MB}{MA}=\frac{NA}{NC}$. Show that there is a point $P$ on the side $[BC]$ such that $\triangle PMN$ and $\triangle ABC$ are similar.` },
    ],
  },
  {
    year: 2014, season: '2013/14', date: 'February 2014',
    source: 'https://drive.google.com/file/d/193RSoU7JlSj-O9EixBMM_ZCC2eTHLUmk/view',
    problems: [
      { topic: 'G', text: String.raw`$ABCD$ is a square. The circle with centre $C$ and radius $CB$ intersects the circle with diameter $AB$ at $E\neq B$. If $AB=2$, determine $AE$.` },
      { topic: 'A', text: String.raw`A family consists of two parents of the same age, and a number of children all of different ages. The average age of the children is 15, and the average age of the whole family is 21. When each child was born, the parents were at least 25 and at most 35 years old. All ages are given in whole numbers of years. Find all possible values of the number of children in this family.` },
      { topic: 'A', text: String.raw`Two cars 100 metres apart are travelling in the same direction along a highway at the speed limit of 60 kph. At one point on the highway, the speed limit increases to 80 kph. Then a little later, it increases to 100 kph. Still later, it increases to 120 kph. Whenever a car passes a point where the speed limit increases, it instantaneously increases its speed to the new speed limit. When both cars are travelling at 120 kph, how far apart are they?` },
      { topic: 'N', text: String.raw`Let $p(x)$ be a polynomial with integer coefficients such that $p(1)=5$ and $p(-1)=11$.
(a) Give an example of $p(x)$ which has an integral root.
(b) Prove that if $p(0)=8$, then $p(x)$ does not have an integral root.` },
      { topic: 'C', text: String.raw`On a $2\times n$ board, you start from the square at the bottom left corner. You are allowed to move from square to adjacent square, with no diagonal moves, and each square must be visited at most once. Moreover, two squares visited on the path may not share a common edge unless you move directly from one of them to the other. We consider two types of paths, those ending on the square at the top right corner and those ending on the square at the bottom right corner. The diagram below shows that there are 4 paths of each type when $n=4$. Prove that the numbers of these two types of paths are the same for $n=2014$.`,
        fig: [{ src: 'img/2014-p5.png', alt: 'The eight paths on a 2 by 4 board: four ending at the top right corner and four ending at the bottom right corner', w: 640 }] },
    ],
  },
  {
    year: 2007, season: '2006/07', date: 'February 7, 2007',
    source: 'https://drive.google.com/file/d/11y6ykXksj-0jjdFwujqoxC-gvytp52TY/view',
    problems: [
      { topic: 'N', text: String.raw`Determine all positive integers $n$ such that $n$ is divisible by any positive integer $m$ which satisfies $m^2+4\le n$.` },
      { topic: 'C', text: String.raw`The numbers 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14 and 15 are arranged to form a $5\times 3$ table in each of the $15!$ possible ways. For each table, we compute the sum of the three numbers in each row, and record in a list the largest and the smallest of these sums. Determine the sum of the $2\times 15!$ numbers on our list.` },
      { topic: 'G', text: String.raw`One angle of a triangle is $36^\circ$ while each of the other two angles is also an integral number of degrees. The triangle can be divided into two isosceles triangles by a straight cut. Determine all possible values of the largest angle of this triangle.` },
      { topic: 'A', text: String.raw`Let $a$, $b$ and $c$ be distinct non-zero real numbers such that $\dfrac{1-a^3}{a}=\dfrac{1-b^3}{b}=\dfrac{1-c^3}{c}$. Determine all possible values of $a^3+b^3+c^3$.` },
      { topic: 'N', text: String.raw`A survey in Alberta was sent to some teachers and students, a total of $2006=2\times 17\times 59$ people. Exactly $a\%$ of the teachers and exactly $b\%$ of the students responded, yielding an overall response rate of exactly $c\%$, where $a$, $b$ and $c$ are integers satisfying $0<a<c<b<100$. For each possible combination of values of $a$, $b$ and $c$, determine the total number of teachers and the total number of students who responded to the survey.` },
    ],
  },
];

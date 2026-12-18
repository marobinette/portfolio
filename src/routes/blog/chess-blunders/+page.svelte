<script>
  import katex from 'katex';

  const r = (tex, display = false) =>
    katex.renderToString(tex, { displayMode: display, throwOnError: false });

  // Display equations
  const eqWin = r(String.raw`W(c) = \frac{1}{1 + e^{-0.00368\,c}}`, true);
  // Model, one row per line: [math, what it means]
  const modelRows = [
    [String.raw`\alpha \sim \mathrm{Normal}(-3,\ 1)`, 'log hazard of a blunder, typical opening'],
    [String.raw`\beta \sim \mathrm{Normal}(0,\ 1)`, 'rating effect, typical opening'],
    [String.raw`\gamma \sim \mathrm{Normal}(0,\ 0.5)`, 'White vs Black, typical opening'],
    [String.raw`\tau \sim \mathrm{Normal}^+(0,\ 0.5)`, 'how much openings differ in blunder risk'],
    [String.raw`\tau_\beta,\ \tau_\gamma \sim \mathrm{Normal}^+(0,\ 0.25)`, 'how much openings differ in their rating and color effects'],
    [String.raw`\theta_j \sim \mathrm{Normal}(\alpha,\ \tau)`, 'blunder level of opening j'],
    [String.raw`\beta_j \sim \mathrm{Normal}(\beta,\ \tau_\beta)`, 'rating effect of opening j'],
    [String.raw`\gamma_j \sim \mathrm{Normal}(\gamma,\ \tau_\gamma)`, 'color effect of opening j'],
    [String.raw`\delta_k - \delta_{k-1} \sim \mathrm{Normal}(0,\ \sigma_\delta)`, 'move effect, smooth from move to move'],
    [String.raw`h_{gk} = 1 - \exp\!\big(-e^{\theta_j + \beta_j r_g + \gamma_j c_g + \delta_k}\big)`, 'chance of a blunder on move k'],
  ].map(([tex, note]) => [r(tex), note]);
  const eqByMove = r(String.raw`P(\text{blunder by move } x) = 1 - \exp\!\Big(-e^{\theta_j + \beta_j r + \gamma_j c} \sum_{k=2}^{x} e^{\delta_k}\Big)`, true);

  // Inline math
  const i_rg = r(String.raw`r_g`);
  const i_cg = r(String.raw`c_g = +\tfrac12`);
  const i_cb = r(String.raw`-\tfrac12`);
  const i_theta = r(String.raw`\theta_j`);
  const i_beta = r(String.raw`\beta_j`);
  const i_gamma = r(String.raw`\gamma_j`);
  const i_delta = r(String.raw`\delta_k`);

  const img = (name) => `/blog/chess-blunders/${name}.png`;
</script>

<svelte:head>
  <title>Choose Your Chess Opening Wisely: A Bayesian Model — Michael Robinette</title>
  <meta name="description" content="Using 20,000 Lichess blitz games and a Bayesian hazard model to ask how soon a player blunders in a given opening, at a given rating, with a given color." />
</svelte:head>

<div class="container">

  <!-- Numbers are from final_model.ipynb (Nov 2026, 5+0 blitz, 20,000 games sampled
       across the month). Gray .todo paragraphs are notes still to write up. -->

  <header class="post-header">
    <div class="meta-row">
      <time class="date">December 2026</time>
      <div class="tags">
        <span class="tag">Bayesian</span>
        <span class="tag">Chess</span>
      </div>
    </div>
    <h1>Choose Your Chess Opening Wisely: A Bayesian Model</h1>
    <p class="lede">
      A 1500-rated blitz player in a typical opening has about a one-in-three
      chance of blundering by move 12 as White, and closer to 42% as Black.
    </p>
  </header>

  <hr />

  <!-- 1. The question -->
  <section>
    <h2>The question</h2>
    <p>
      C. E. Shannon estimated the number of possible chess games at around 10<sup>120</sup>.
      Part of what constrains this space and determines the quality of these games is the opening sequence.
      The sequence of theoretically sound opening moves is known as opening
      theory. Mastering it typically requires a deep knowledge of chess that is
      beyond most amateurs, but the conventional wisdom is simple: develop your
      pieces, occupy the center, and get your king to safety, often by castling.
      So when building an opening repertoire, amateurs are taught to choose
      openings that follow these principles. But an opening is only as good as
      the player's ability to play it without a serious mistake, or blunder,
      which leads to our question:
    </p>
    <blockquote>
      For a player of a given rating and color, in a given opening, what is the
      chance that they blunder by move <em>x</em>?
    </blockquote>
    <p>
      Two things make this harder than comparing raw blunder rates: weaker
      players likely favor some openings over others, and some openings are
      played thousands of times while others appear in only one or two games.
    </p>
  </section>

  <hr />

  <!-- 2. Data -->
  <section>
    <h2>The data</h2>
    <p>
      We analyze 19,227 randomly sampled 5+0 (five minutes per player, no increment)
      blitz games from the November 2026 <a href="https://database.lichess.org/">Lichess open database</a>.
      For each move, we record both players' ratings, the opening, and the engine
      evaluation before and after the move.
    </p>
    <p>
      We score blunders using the exact calculation that
      <a href="https://github.com/lichess-org/lila/blob/cf9e10df24b767b3bc5ee3d88c45437ac722025d/modules/analyse/src/main/WinPercent.scala#L27">Lichess uses</a>.
      An engine evaluation of <em>c</em> centipawns (capped at ±1000) is
      converted to a win probability
    </p>
    <div class="eq-block">{@html eqWin}</div>
    <p>
      and a move is a blunder if it lowers the player's win probability by at
      least 15 percentage points. Lichess states this threshold as 0.3, but on a
      [−1, 1] "winning chances" scale equal to 2<em>W</em> − 1, so 0.3 there is 15
      percentage points of win probability, not 30.
    </p>
    <p>
      Since our question is about the opening, we follow each game from move 2
      to each player's 12th move, by which point both sides have usually
      finished developing, and stop at the first blunder by either player. That
      blunder counts; later moves don't. Once someone has blundered, the
      position turns sharp and further blunders by either player become much
      more likely, so stopping there keeps the moves we count independent. We
      also only count moves played while the game is still in the balance
      (engine evaluation within ±3 pawns), since in decided positions even a bad
      move barely changes the win probability. About 58% of games see a blunder
      by move 12.
    </p>
    <p>
      Lastly, we group games by opening family (e.g. Sicilian Defense as opposed
      to Sicilian Defense: Najdorf Variation), which gives 131 families with a
      median of 21 games each; 42 families have fewer than 10 games. We
      summarize each game separately for each player, so each game contributes
      two records, one for each side.
    </p>

    <figure>
      <img src={img('eda')} alt="Blunder rate by move number, by opening popularity, and by average player rating" loading="lazy" />
      <figcaption>
        <strong>Raw blunder rates.</strong> (a) Blunders per 100 counted moves at
        each move number. (b) Raw blunder rate of each opening family against the
        number of games (log scale). (c) Raw blunder rate against the average
        rating of the family's players; point size shows the number of games.
        Dashed line: overall rate.
      </figcaption>
    </figure>

    <p>
      The figure shows the three problems that shape our methods. In panel (a),
      almost no one blunders in the first few moves, which are mostly book
      moves, and the risk climbs steadily as the game leaves theory, so the
      model needs to know how far into the game a move is. In panel (b), the
      blunder rates of small families swing wildly while large families stay
      close to the overall rate, so the raw rates of small families are mostly
      noise. In panel (c), families played by weaker players blunder more, so
      part of what looks like an opening effect is really a rating effect.
    </p>
  </section>

  <hr />

  <!-- 3. The model -->
  <section>
    <h2>The model</h2>
    <p>
      We treat every counted move as a small gamble. The chance that a player
      blunders on move <em>k</em>, given that no one has blundered yet, is the
      <strong>hazard</strong> of a blunder. For each opening family <em>j</em>, we
      estimate a blunder level {@html i_theta}, a rating effect {@html i_beta},
      and a color effect {@html i_gamma}, together with their population means
      and spreads, plus a move effect {@html i_delta} shared by all openings:
    </p>

    <div class="model-table">
      <table>
        <tbody>
          {#each modelRows as [tex, note]}
            <tr><td class="math">{@html tex}</td><td class="note">{note}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>

    <p>
      Here {@html i_rg} is the player's standardized rating (mean 1446, standard
      deviation 401) and {@html i_cg} if the player had White and {@html i_cb} if
      Black. Because the openings share a population distribution, an opening
      seen in only 20 games borrows strength from the others and gets a sensible
      estimate instead of a noisy one: this is partial pooling. Stitching the
      per-move hazards together answers our question directly:
    </p>

    <div class="eq-block highlight">{@html eqByMove}</div>

    <p>
      We fit the model in <a href="https://mc-stan.org/">Stan</a> with 4 chains
      of 1,000 warmup and 500 sampling iterations, for 2,000 posterior draws,
      which takes about seven minutes per chain. The model samples cleanly: no
      divergent transitions, a largest R̂ of 1.011, and a lowest bulk effective
      sample size of about 550.
    </p>
  </section>

  <hr />

  <!-- 4. Rating and color -->
  <section>
    <h2>Rating matters most, and Black has it harder</h2>

    <figure>
      <img src={img('typical_curves')} alt="Chance of a blunder by each move in a typical opening, for ratings 1000, 1500 and 2000, as White and Black" loading="lazy" />
      <figcaption>
        <strong>Chance of a first blunder by each move in a typical opening</strong>,
        for players rated 1000, 1500 and 2000. Solid lines: White; dashed: Black.
      </figcaption>
    </figure>

    <p>
      Rating has by far the largest effect. In a typical opening, the chance of
      blundering by move 12 falls from about 58% (White) and 68% (Black) at a
      rating of 1000, to 34% and 42% at 1500, and 18% and 23% at 2000. Each 400
      rating points cuts the per-move blunder risk by about 44% (hazard ratio
      0.56, 90% interval 0.54 to 0.57).
    </p>
    <p>
      Color matters too. In a typical opening, White's per-move risk is about
      23% lower than Black's (hazard ratio 0.77, 0.72 to 0.82): by move 12, White
      is about 8 percentage points less likely to have blundered (6 to 10).
    </p>
  </section>

  <hr />

  <!-- 5. Openings -->
  <section>
    <h2>The most blunder-prone openings</h2>
    <p>
      Opening choice matters too. In the riskiest openings, the per-move blunder risk is
      about twice that of a typical opening; in the safest, it is about a third lower.
      One standard deviation of the opening effects multiplies the per-move blunder risk
      by about 1.45. The figures below show the most and least blunder-prone openings
      with at least 20 games.
    </p>

    <figure>
      <img src={img('top10_openings')} alt="Ten most blunder-prone openings: chance of a blunder by move 12 and by move" loading="lazy" />
      <figcaption>
        <strong>Most blunder-prone openings</strong> with at least 20 games, for an
        average-rated player (1446), averaged over the two colors. (a) Posterior
        distribution of the chance of a blunder by move 12; gray band: typical
        opening (90% interval). (b) Posterior median chance of a blunder by each move.
      </figcaption>
    </figure>

    <p>
      The most blunder-prone are dominated by gambits, which give up material
      for development and attacking chances and lead to sharp, unbalanced
      positions in which a single inaccurate move can lose: the King's Gambit
      Accepted, the Blackmar-Diemer, the King's Gambit Declined, the Danish, the
      Elephant and the Latvian. In the King's Gambit Accepted, the per-move
      blunder risk is about twice that of a typical opening, and an average
      player has roughly a two-in-three chance of blundering by move 12. Note
      how wide the Latvian's distribution is: with only 21 games, the model is
      honest that it can't pin it down.
    </p>

    <figure>
      <img src={img('top9_curves')} alt="Chance of a blunder by each move in the nine most blunder-prone openings, by rating and color" loading="lazy" />
      <figcaption>
        <strong>The nine most blunder-prone openings, by rating and color.</strong>
        Chance of a first blunder by each move for players rated 1000, 1500 and
        2000. Solid lines: White; dashed: Black. Thin gray line: a typical
        opening at 1500, for reference.
      </figcaption>
    </figure>

    <p>
      Broken out by rating and color, even a 2000-rated player in these gambits
      carries about the same risk as a 1500-rated player in a typical opening.
      In most of them Black is worse off at every rating, and the Petrov stands
      out: a 1500-rated player as Black blunders about as often as a 1000-rated
      player as White. In the King's Gambit Declined and the Elephant Gambit, by
      contrast, color barely matters.
    </p>

    <figure>
      <img src={img('bottom10_openings')} alt="Ten least blunder-prone openings" loading="lazy" />
      <figcaption>
        <strong>Least blunder-prone openings</strong> with at least 20 games, same layout.
      </figcaption>
    </figure>

    <p>
      The least blunder-prone are mostly classical, closed defenses against
      1. d4, such as the Old Indian, the King's Indian, the Grünfeld, the
      Semi-Slav, the Slav and the Queen's Gambit Declined, along with the London
      System and the King's Indian Attack, where play is slower and more
      positional. In these openings an average player's per-move risk is about
      a third lower than in a typical opening.
    </p>

    <figure>
      <img src={img('bottom9_curves')} alt="Chance of a blunder by each move in the nine least blunder-prone openings, by rating and color" loading="lazy" />
      <figcaption>
        <strong>The nine least blunder-prone openings, by rating and color</strong>,
        same layout and scale as above.
      </figcaption>
    </figure>

    <p>
      On the same scale, the curves sit much lower: at 1500, most of these
      openings stay below the typical opening, and at 2000 the chance of a
      blunder by move 12 is only about 11–22%. Black is usually still worse off,
      most clearly in the Queen's Gambit Declined and the Slav; in the Slav, a
      1500-rated Black player blunders about as often as a 1000-rated White
      player. In the London System and the Old Indian, color barely matters.
    </p>
  </section>

  <hr />

  <!-- 6. Color by opening -->
  <section>
    <h2>Which side should you be on?</h2>

    <figure>
      <img src={img('color_effects')} alt="White minus Black difference in chance of a blunder by move 12, by opening" loading="lazy" />
      <figcaption>
        <strong>White minus Black chance of a blunder by move 12</strong> for
        openings with at least 150 games, average-rated player. Negative values
        mean White blunders less.
      </figcaption>
    </figure>

    <p>
      Within openings, the color gap varies a lot. In most common openings,
      Black is the side more likely to blunder early, but by very different
      amounts: from a few points in the French and the Caro-Kann, to more than
      13 points in the Ruy Lopez and the Scotch, and about 25 points in the
      Petrov and the Queen's Gambit Accepted. Only the Van't Kruijs leans the
      other way, and not clearly.
    </p>
  </section>

  <hr />

  <!-- 7. Model checks -->
  <section>
    <h2>Does the model actually fit?</h2>

    <figure>
      <img src={img('checks')} alt="Observed blunder rate by move number and by opening against the model's predictions" loading="lazy" />
      <figcaption>
        <strong>Model checks.</strong> (a) Observed blunder rate at each move
        against the model's 90% interval. (b) Observed blunder rate of each
        opening family with at least 50 games (points), sorted from lowest to
        highest, with 90% intervals (bars).
      </figcaption>
    </figure>

    <p>
      We compare the model's predictions to the data, move by move. Among the
      moves actually played at each move number, the observed blunder rate
      should look like a rate replicated from the model on those same moves. The
      blunder risk climbs from about 0.3% at move 2 to about 7% at move 12, and
      the model tracks it at every move. It also captures the rating effect (all
      3 rating bands inside the 90% interval), the color effect (both colors
      inside), and the openings, with only 3 of 131 families and none of the 64
      opening-by-color cells outside their 90% intervals. The model uses all 131
      openings in the fit; the figure shows those with at least 50 games for
      readability. These checks are somewhat lenient, since each opening's
      effect is fit to the same games we check it against.
    </p>
  </section>

  <hr />

  <!-- 8. Discussion -->
  <section>
    <h2>So, does your opening matter?</h2>
    <p>
      Rating matters most. In a typical opening, a 1000-rated player has better
      than even odds of blundering by move 12, while a 2000-rated player has
      about a one-in-five chance. But the opening still matters: the gap between
      the trappiest gambits and the most solid defenses is about as large as
      900 rating points, although the extremes rest on few games and are
      correspondingly uncertain. Color matters least, but not nothing: White is
      safer in a typical opening, and in a handful of openings the gap is large.
      So, to answer our question: a player's chance of an early blunder is set
      mostly by their rating, shifted substantially by their choice of opening,
      and more modestly by the color of their pieces.
    </p>
    <p>
      This is consistent with opening theory. The most blunder-prone openings
      are gambits that trade material for activity and leave sharp, unbalanced
      positions; the least blunder-prone are classical defenses where play is
      slower and more positional.
    </p>
  </section>

  <hr />
</div>

<style>
  .container {
    max-width: 680px;
    margin: 0 auto;
    padding: 0 1.5rem;
  }

  .post-header { margin-bottom: 2.5rem; }

  .meta-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    margin-bottom: 1.25rem;
  }

  .date {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--ink-muted);
  }

  .tags { display: flex; gap: 0.4rem; }

  h1 {
    font-size: 2.4rem;
    letter-spacing: -0.02em;
    margin-bottom: 1.25rem;
    line-height: 1.15;
  }

  .lede { font-size: 1.05rem; line-height: 1.7; }

  blockquote {
    margin: 1.6rem 0;
    padding: 0.2rem 0 0.2rem 1.25rem;
    border-left: 3px solid var(--accent);
    font-style: italic;
    line-height: 1.7;
  }

  section { margin: 2.5rem 0; }

  h2 {
    font-size: 1.3rem;
    margin-bottom: 1rem;
    letter-spacing: -0.01em;
  }

  p {
    margin-bottom: 1.2em;
    line-height: 1.8;
    font-size: 0.97rem;
  }
  p:last-child { margin-bottom: 0; }

  ul, ol { line-height: 1.8; font-size: 0.97rem; padding-left: 1.25rem; }

  figure { margin: 2rem 0; }

  figure img {
    width: 100%;
    height: auto;
    display: block;
    border: 1px solid var(--rule);
    border-radius: 4px;
    background: #fff;
  }

  figcaption {
    margin-top: 0.6rem;
    font-size: 0.85rem;
    line-height: 1.6;
    color: var(--ink-muted);
  }

  .eq-block {
    margin: 1.6rem 0;
    padding: 1.5rem 1.75rem;
    background: var(--bg-alt);
    border: 1px solid var(--rule);
    border-radius: 4px;
    overflow-x: auto;
    display: flex;
    justify-content: safe center;   /* never clip the left edge when an equation is wide */
  }

  .model-table {
    margin: 1.6rem 0;
    padding: 1.5rem 1.75rem;
    background: var(--bg-alt);
    border: 1px solid var(--rule);
    border-radius: 4px;
    overflow-x: auto;
  }

  .model-table table { width: 100%; border-collapse: collapse; margin: 0; }

  .model-table td {
    padding: 0.35rem 0;
    vertical-align: middle;
    border: none;
  }

  .model-table td.math { white-space: nowrap; padding-right: 1.5rem; }

  .model-table td.note {
    font-size: 0.85rem;
    line-height: 1.5;
    color: var(--ink-muted);
  }

  .eq-block.highlight {
    border-color: color-mix(in srgb, var(--accent) 40%, transparent);
    background: color-mix(in srgb, var(--accent) 5%, var(--bg-alt));
  }

  /* Draft placeholders: muted text so unfinished sections are easy to spot.
     Delete this rule (and the class="todo" wrappers) as you fill sections in. */
  .todo {
    color: var(--ink-muted);
  }
</style>

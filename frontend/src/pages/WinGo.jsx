import {
  CountdownCover,

  RoundResults
} from './RoundEffects';

import {NumberBall} from './LotteryFrame';
import {RoundActions,RoundTicket} from './RoundBoard';

import './WinGo.css';

function Ball({ number }) {
  const value = Number(number);
  const base = value % 2 ? '#18ba69' : '#ff4045';
  const isViolet = value === 0 || value === 5;

  return (
    <NumberBall
      number={number}
      color={base}
      accent={isViolet ? '#aa39ff' : base}
    />
  );
}

export default function WinGo({
  multiplier,
  multipliers,
  onMultiplierChange,
  data,
  left,
  choice,
  selected = [],
  selectionMode = 'single',
  changeSelectionMode,
  locked,
  pick,
  message,
  choose,
  showRules,
  children,
  busy = false
}) {
  const {
    name,
    seconds,
    history = [],
    options = {}
  } = data;

  const colors = options.Color || [];
  const numbers = options.Number || [];
  const sizes = options.Size || [];

  const roundPicks = (data.mine || []).filter(
    item =>
      item.closes_at === data.closes_at &&
      item.seconds === seconds
  );

  function isSaved(id) {
    return roundPicks.some(
      item => item.choice === id
    );
  }

  function handleChoose(id) {
    if (locked || busy || isSaved(id)) return;

    choose(id);
  }

  function option(group, value, content) {
    const id = group + ':' + value;
    const active = selected.includes(id);
    const alreadySaved = isSaved(id);

    return (
      <button
        key={id}
        type="button"
        className={'wg-' + value}
        aria-pressed={active}
        aria-label={
          group + ' ' + value +
          (alreadySaved ? ' already saved' : '')
        }
        disabled={locked || busy || alreadySaved}
        onClick={() => handleChoose(id)}
        style={
          active
            ? {
                outline: '3px solid #ffcf33',
                outlineOffset: '-3px',
                boxShadow:
                  '0 0 0 2px rgba(255,207,51,.3)'
              }
            : alreadySaved
              ? {
                  opacity: 0.45,
                  cursor: 'not-allowed'
                }
              : undefined
        }
      >
        {content ?? value}
      </button>
    );
  }

  function selectRandom() {
    if (locked || busy) return;

    const available = numbers.filter(
      number => !isSaved('Number:' + number)
    );

    if (!available.length) return;

    const random = available[
      Math.floor(Math.random() * available.length)
    ];

    handleChoose('Number:' + random);
  }

  const statusText =
    left <= 5
      ? 'Round closing…'
      : selected.length
        ? 'Selected ' + selected[0].replace(':', ' ')
        : pick
          ? 'Saved · ' +
            pick.choice.replace(':', ' ') +
            ' · Choose another'
          : 'Choose a number, color or size · ' + (data.practice ? 'Free practice' : data.demo ? 'Demo coins' : 'Real money (INR)');

  return (
    <>
      <RoundTicket data={data} left={left} showRules={showRules}>
            {history.length
              ? history
                  .filter(
                    row =>
                      Array.isArray(row.result) &&
                      row.result.length > 0
                  )
                  .slice(0, 5)
                  .map(row => (
                    <Ball
                      key={row.closes_at}
                      number={row.result[0]}
                    />
                  ))
              : 'First draw pending'}
      </RoundTicket>

      {data.enabled ? (
        <section className="wg-board round-zone">
          <CountdownCover left={left} />

          <fieldset disabled={locked || busy}>
            <div className="wg-colors">
              {colors.map(color =>
                option('Color', color)
              )}
            </div>

            <div className="wg-numbers">
              {numbers.map(number =>
                option(
                  'Number',
                  number,
                  <Ball number={number} />
                )
              )}
            </div>

            <RoundActions multiplier={multiplier} multipliers={multipliers} onMultiplierChange={onMultiplierChange}
              disabled={locked||busy||numbers.every(number=>isSaved('Number:'+number))} random={selectRandom}/>
            <div className="wg-size">
              {sizes.map(size =>
                option('Size', size)
              )}
            </div>
          </fieldset>

          <p role="status">
            {statusText}
          </p>
        </section>
      ) : (
        <p className="wg-board">
          Predictions paused by admin.
        </p>
      )}

      {message && (
        <p role="alert">
          {message}
        </p>
      )}

      <RoundResults
        game={name === 'WinGo' ? 'wingo' : 'trx'}
        name={name}
        mine={data.mine}
      />

      {children}
    </>
  );
}

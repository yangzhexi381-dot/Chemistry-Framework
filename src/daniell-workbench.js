(function () {
  'use strict';
  const form = document.getElementById('daniell-form');
  const emf = document.getElementById('daniell-emf');
  const quotient = document.getElementById('daniell-quotient');
  const error = document.getElementById('daniell-error');
  const { daniell } = window.CFModels.electrochemicalCell;

  function calculate() {
    const { temperatureK, aZn2, aCu2 } = form.elements;
    try {
      const { emfV, reactionQuotient } = daniell({
        temperatureK: temperatureK.valueAsNumber,
        aZn2: aZn2.valueAsNumber,
        aCu2: aCu2.valueAsNumber
      });
      emf.textContent = emfV.toFixed(4) + ' V';
      quotient.textContent = Number(reactionQuotient.toPrecision(4)).toString();
      error.hidden = true;
    } catch (issue) {
      emf.textContent = quotient.textContent = '—';
      error.textContent = issue.message;
      error.hidden = false;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });
  form.addEventListener('reset', () => requestAnimationFrame(calculate));
  calculate();
})();

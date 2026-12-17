describe('Power Desk dashboard', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit('/');
  });

  it('shows the dashboard with all widgets', () => {
    cy.contains('h2', 'Dashboard');
    cy.contains('Spot prices');
    cy.contains('Price chart');
    cy.contains('Trades');
  });

  it('connects to the live price feed', () => {
    cy.contains('.ant-card', 'Spot prices').within(() => {
      cy.contains('Live', { timeout: 10_000 });
      for (const area of ['DE', 'FR', 'NL', 'AT']) {
        cy.contains('td', area);
      }
    });
  });

  it('updates prices over time', () => {
    cy.contains('.ant-card', 'Spot prices').within(() => {
      cy.contains('tr', 'DE')
        .find('td')
        .eq(1)
        .invoke('text')
        .then((firstPrice) => {
          cy.contains('tr', 'DE')
            .find('td')
            .eq(1)
            .should(($cell) => {
              expect($cell.text()).not.to.equal(firstPrice);
            });
        });
    });
  });

  it('receives trades', () => {
    cy.contains('.ant-card', 'Trades')
      .find('.ant-table-row', { timeout: 10_000 })
      .should('have.length.greaterThan', 0);
  });

  it('switches the chart market area', () => {
    cy.contains('.ant-segmented-item', 'FR').click();
    cy.contains('.ant-segmented-item', 'FR').should(
      'have.class',
      'ant-segmented-item-selected'
    );
  });

  it('toggles the dark theme', () => {
    cy.get('.ant-switch').should('have.attr', 'aria-checked', 'false').click();
    cy.get('.ant-switch').should('have.attr', 'aria-checked', 'true');
  });
});

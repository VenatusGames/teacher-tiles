// Local Playwright pages only. Use this for interactions that need paid tiles.
// Access-policy tests should set up their own account scenarios.
module.exports = async function useSubscriber(page) {
  await page.evaluate(() => {
    if (location.hostname !== 'tiles.test') throw Error('Expected the offline TeacherTiles fixture');
    window.TeacherTilesAccount = {state:{signedIn:true,ready:true,subscriptionActive:true}};
    applyMenuView();
  });
};

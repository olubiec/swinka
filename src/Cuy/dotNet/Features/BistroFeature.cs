using System;
using Newtonsoft.Json.Linq;
using Cuy.Core;

namespace Cuy.Features
{
    /// <summary>
    /// The bistro page (web/bistro) decides when the next pig joins: Kuki, Ned, James, Glen, Racuch.
    /// Here that pig becomes a member of the family, so it can also walk on the desktop.
    /// </summary>
    public class BistroFeature : HomeFeatureBase
    {
        public override string Id => "bistro";

        /// <summary>The bistro has no vet, so the pig on the desktop gets well by itself.</summary>
        public override void Tick(TimeSpan gameElapsed, BrainController brain)
        {
            brain?.Pet?.State?.Health?.Active?.Clear();
        }

        public override bool HandleMessage(string type, JObject message, BrainController brain)
        {
            if (type != "bistro.join" && type != "bistro.snack") return false;

            var pet = brain?.Pet;
            if (pet?.State == null) return true;
            pet.State.EnsureRosterInitialized();

            if (type == "bistro.snack")
            {
                // The vegetable was already taken from the bistro pantry; the page sends "feed" right after this.
                string item = message?.Value<string>("item");
                if (ItemCatalog.Default?.GetItem(item) != null) pet.AddItem(item, 1);
                return true;
            }

            string id = message?.Value<string>("pigId");
            AdoptResult result = pet.AdoptFromBistro(id, new Random(), pet.Clock != null ? pet.Clock.UtcNow : DateTime.UtcNow);
            BrainController.Log("[Bistro] " + id + " joins: " + result);
            return true;
        }
    }
}

using System;
using System.IO;
using System.Linq;
using Cuy.Core.Input;
using Cuy.Core.Pigs;
using Cuy.Core.Time;
using Newtonsoft.Json.Linq;
using Xunit;

namespace Cuy.Core.Tests
{
    public class BistroJoinTests
    {
        private static readonly DateTime Now = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        private static Pet CreatePet()
        {
            string dir = AppContext.BaseDirectory;
            while (!File.Exists(Path.Combine(dir, "Cuy.sln"))) dir = Path.GetDirectoryName(dir)!;
            var state = GameState.CreateNew("test", Now);
            state.EnsureRosterInitialized();
            return new Pet(state, new ManualClock(Now), Balance.CreateDefault())
            {
                NamedPigs = NamedPigCatalog.Load(File.ReadAllText(Path.Combine(dir, "assets/data/pigs_named.json")))
            };
        }

        [Fact]
        public void EveryBistroPig_JoinsWithoutWaitingAndWithoutCost()
        {
            var pet = CreatePet();
            int before = pet.State.Roster.Count, clovers = pet.State.Clovers;

            foreach (string id in new[] { "kuki", "ned", "james", "glen", "racuch" })
            {
                Assert.Equal(AdoptResult.Ok, pet.AdoptFromBistro(id, new Random(1), Now));
                Assert.Contains(pet.State.Roster, p => p.NamedId == id && !p.Memorial);
            }

            Assert.Equal(before + 5, pet.State.Roster.Count);
            Assert.Equal(clovers, pet.State.Clovers);
        }

        [Fact]
        public void SamePigTwice_UnknownPig_AndFullFamily_AreRefused()
        {
            var pet = CreatePet();
            Assert.Equal(AdoptResult.Ok, pet.AdoptFromBistro("kuki", new Random(1), Now));
            Assert.Equal(AdoptResult.AlreadyAdopted, pet.AdoptFromBistro("KUKI", new Random(1), Now));
            Assert.Equal(AdoptResult.UnknownPig, pet.AdoptFromBistro("nobody", new Random(1), Now));

            pet.MaxRoster = pet.State.Roster.Count;
            Assert.Equal(AdoptResult.RosterFull, pet.AdoptFromBistro("ned", new Random(1), Now));
        }

        [Fact]
        public void Messages_NeedTheirIds()
        {
            Assert.True(MessageValidator.Validate(JObject.Parse(@"{ ""type"": ""bistro.join"", ""pigId"": ""ned"" }")).IsOk);
            Assert.True(MessageValidator.Validate(JObject.Parse(@"{ ""type"": ""bistro.join"" }")).IsInvalid);
            Assert.True(MessageValidator.Validate(JObject.Parse(@"{ ""type"": ""bistro.snack"", ""item"": ""bell_pepper"" }")).IsOk);
            Assert.True(MessageValidator.Validate(JObject.Parse(@"{ ""type"": ""bistro.snack"" }")).IsInvalid);
        }
    }
}

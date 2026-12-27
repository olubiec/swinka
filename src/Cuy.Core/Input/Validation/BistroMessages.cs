using System.Collections.Generic;

namespace Cuy.Core.Input.Validation
{
    public sealed class BistroMessages : IMessageRuleSet
    {
        public IEnumerable<MessageRule> Rules => new[]
        {
            new MessageRule("bistro.join", FieldRule.Id("pigId")),
            new MessageRule("bistro.snack", FieldRule.Id("item"))
        };
    }
}

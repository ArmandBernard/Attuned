import { OperatorDto, SignDto, StringFieldsDto } from "@dtos";
import { RuleDto } from "@views/playlists/ruleDto.ts";

export const defaultRule: RuleDto = {
  RuleType: "String",
  Field: StringFieldsDto.Artist,
  Operator: OperatorDto.Contains,
  Sign: SignDto.Positive,
  ValueA: "",
};

import ts from 'typescript';

const arithmetic = new Set(['+', '-', '*', '/', '%', '**', '&', '|', '^', '<<', '>>', '>>>']);
const assignments = new Set([...arithmetic].map((operator) => `${operator}=`));

export const exactMoney = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { useBigInt: 'Money arithmetic must use bigint operands.' },
  },
  create(context) {
    const services = context.sourceCode.parserServices;
    const checker = services.program.getTypeChecker();
    const isTypedAs = (node, type) => {
      const operand = services.getTypeAtLocation(node);
      return !(operand.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) && checker.isTypeAssignableTo(operand, type);
    };
    const isBigInt = (node) => isTypedAs(node, checker.getBigIntType());
    const isString = (node) => isTypedAs(node, checker.getStringType());
    const report = (node) => context.report({ node, messageId: 'useBigInt' });

    function checkOperands(node) {
      if ((node.operator === '+' || node.operator === '+=') && isString(node.left) && isString(node.right)) return;
      if (!isBigInt(node.left) || !isBigInt(node.right)) report(node);
    }

    return {
      BinaryExpression(node) {
        if (arithmetic.has(node.operator)) checkOperands(node);
      },
      AssignmentExpression(node) {
        if (assignments.has(node.operator)) checkOperands(node);
      },
      UpdateExpression(node) {
        if (!isBigInt(node.argument)) report(node);
      },
      UnaryExpression(node) {
        if (node.operator === '+' || (node.operator === '~' && !isBigInt(node.argument))) report(node);
      },
      Literal(node) {
        if (typeof node.value === 'number' && !Number.isSafeInteger(node.value)) report(node);
      },
    };
  },
};

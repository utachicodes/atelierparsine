// Fabrique un middleware qui valide req.body avec un schéma Zod.
// Si la validation échoue, on répond 400 avec les détails des champs fautifs.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        error: 'Données invalides.',
        details: result.error.flatten().fieldErrors,
      });
    }

    // req.body ne contient que les champs autorisés par le schéma (Zod retire le reste).
    req.body = result.data;
    next();
  };
}

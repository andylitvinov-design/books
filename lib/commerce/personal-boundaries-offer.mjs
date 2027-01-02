// Public lesson identities only. Server order verification remains mandatory.
export const boundariesPrefix='module_personal_boundaries_'
export const boundariesLessons=Object.freeze(['window','meadow','circle','house','fortress','brook','gate','bridge']
 .map(slug=>boundariesPrefix+slug+'_v1'))
export const boundariesTrial=id=>boundariesLessons.slice(0,3).includes(id)

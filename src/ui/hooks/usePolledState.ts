import { useEffect, useRef, useState } from 'react'

function shallowEqual(a: object, b: object): boolean {
  const ak = Object.keys(a) as (keyof typeof a)[]
  const bk = Object.keys(b)
  return ak.length === bk.length && ak.every((k) => Object.is(a[k], b[k as keyof typeof b]))
}

/**
 * Simülasyonun kendiliğinden değişen durumunu (ör. otomatik oynatmanın bitmesi) arayüze taşır.
 * `read` düzenli aralıkla çağrılır; sonuç öncekiyle yüzeysel olarak aynıysa yeniden render edilmez,
 * bu yüzden `read` yalnızca ilkel değerlerden oluşan küçük bir nesne dönmelidir.
 */
export function usePolledState<T extends object>(read: () => T, intervalMs = 100): T {
  const [state, setState] = useState(read)
  const readRef = useRef(read)

  useEffect(() => {
    readRef.current = read
  })

  useEffect(() => {
    const id = setInterval(() => {
      setState((previous) => {
        const next = readRef.current()
        return shallowEqual(previous, next) ? previous : next
      })
    }, intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  return state
}
